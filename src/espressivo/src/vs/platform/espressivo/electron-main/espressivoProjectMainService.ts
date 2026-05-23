/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Disposable } from '../../../base/common/lifecycle.js';
import { IEnvironmentMainService } from '../../environment/electron-main/environmentMainService.js';
import { ILogService } from '../../log/common/log.js';
import { ESPRESSIVO_ACTIVE_SCORE_STATE_PATH, ESPRESSIVO_PREVIEW_API_ORIGIN, ESPRESSIVO_PRODUCT_NAME, ESPRESSIVO_PROJECT_STATE_DIR, ESPRESSIVO_RUNTIME_ROOT } from '../common/espressivo.js';
import { IEspressivoProjectService, type IEspressivoProjectResult, type IEspressivoProjectState } from '../common/espressivoProject.js';

export class EspressivoProjectMainService extends Disposable implements IEspressivoProjectService {

	declare readonly _serviceBrand: undefined;

	constructor(
		@IEnvironmentMainService private readonly environmentMainService: IEnvironmentMainService,
		@ILogService private readonly logService: ILogService
	) {
		super();
	}

	async ensureProject(projectRoot: string): Promise<IEspressivoProjectResult<IEspressivoProjectState>> {
		if (!projectRoot) {
			return { ok: false, message: 'No Espressivo project root is available' };
		}

		const normalizedProjectRoot = resolve(projectRoot);
		const createdFiles: string[] = [];
		const createdDirectories: string[] = [];
		const copiedTemplateFiles: string[] = [];
		const missingTemplateFiles: string[] = [];

		try {
			this.ensureDirectory(normalizedProjectRoot, createdDirectories);
			for (const relativePath of [
				'source',
				'work',
				'work/history',
				'render',
				'output',
				ESPRESSIVO_PROJECT_STATE_DIR,
				'.agents',
				'.agents/skills'
			]) {
				this.ensureDirectory(join(normalizedProjectRoot, relativePath), createdDirectories);
			}

			const now = new Date().toISOString();
			const activeScorePath = join(normalizedProjectRoot, 'work', 'score.krn');
			const activeScoreStatePath = join(normalizedProjectRoot, ESPRESSIVO_ACTIVE_SCORE_STATE_PATH);
			const projectConfigPath = join(normalizedProjectRoot, ESPRESSIVO_PROJECT_STATE_DIR, 'project.json');
			const runtimeStatePath = join(normalizedProjectRoot, ESPRESSIVO_PROJECT_STATE_DIR, 'runtime.json');
			const settingsPath = join(normalizedProjectRoot, ESPRESSIVO_PROJECT_STATE_DIR, 'settings.json');

			this.writeFileIfMissing(projectConfigPath, this.projectConfigJson(normalizedProjectRoot, now), createdFiles);
			this.writeFileIfMissing(runtimeStatePath, this.runtimeStateJson(activeScoreStatePath, now), createdFiles);
			this.writeFileIfMissing(settingsPath, this.settingsJson(now), createdFiles);
			this.writeFileIfMissing(activeScorePath, this.emptyScoreTemplate(), createdFiles);
			this.writeFileIfMissing(activeScoreStatePath, this.activeScoreStateJson(activeScorePath, now), createdFiles);
			this.writeFileIfMissing(join(normalizedProjectRoot, 'work', 'arrangement-state.json'), this.arrangementStateJson(now), createdFiles);
			this.writeFileIfMissing(join(normalizedProjectRoot, 'MEMORY.md'), this.memoryTemplate(), createdFiles);
			this.copyTemplateIfMissing('AGENTS.md', join(normalizedProjectRoot, 'AGENTS.md'), copiedTemplateFiles, missingTemplateFiles);
			this.copyTemplateDirectoryIfMissing('.agents/skills', join(normalizedProjectRoot, '.agents', 'skills'), copiedTemplateFiles, missingTemplateFiles);

			return {
				ok: true,
				message: `${ESPRESSIVO_PRODUCT_NAME} project is ready`,
				data: {
					projectRoot: normalizedProjectRoot,
					projectConfigPath,
					runtimeStatePath,
					settingsPath,
					activeScoreStatePath,
					activeScorePath,
					createdFiles,
					createdDirectories,
					copiedTemplateFiles,
					missingTemplateFiles
				}
			};
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			this.logService.warn(`[Espressivo] Project setup failed: ${message}`);
			return { ok: false, message };
		}
	}

	private ensureDirectory(directory: string, createdDirectories: string[]): void {
		if (existsSync(directory)) {
			return;
		}

		mkdirSync(directory, { recursive: true });
		createdDirectories.push(directory);
	}

	private writeFileIfMissing(file: string, contents: string, createdFiles: string[]): void {
		if (existsSync(file)) {
			return;
		}

		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, contents);
		createdFiles.push(file);
	}

	private copyTemplateIfMissing(templateRelativePath: string, target: string, copiedTemplateFiles: string[], missingTemplateFiles: string[]): void {
		if (existsSync(target)) {
			return;
		}

		const template = this.runtimeTemplatePath(templateRelativePath);
		if (!template || !existsSync(template)) {
			missingTemplateFiles.push(templateRelativePath);
			return;
		}

		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, readFileSync(template, 'utf8'));
		copiedTemplateFiles.push(target);
	}

	private copyTemplateDirectoryIfMissing(templateRelativePath: string, targetDirectory: string, copiedTemplateFiles: string[], missingTemplateFiles: string[]): void {
		const templateDirectory = this.runtimeTemplatePath(templateRelativePath);
		if (!templateDirectory || !existsSync(templateDirectory)) {
			missingTemplateFiles.push(templateRelativePath);
			return;
		}

		this.copyDirectoryEntries(templateDirectory, targetDirectory, copiedTemplateFiles);
	}

	private copyDirectoryEntries(sourceDirectory: string, targetDirectory: string, copiedTemplateFiles: string[]): void {
		mkdirSync(targetDirectory, { recursive: true });

		for (const entry of readdirSync(sourceDirectory)) {
			const source = join(sourceDirectory, entry);
			const target = join(targetDirectory, entry);
			const sourceStat = statSync(source);

			if (sourceStat.isDirectory()) {
				this.copyDirectoryEntries(source, target, copiedTemplateFiles);
				continue;
			}

			if (existsSync(target)) {
				continue;
			}

			mkdirSync(dirname(target), { recursive: true });
			writeFileSync(target, readFileSync(source));
			copiedTemplateFiles.push(target);
		}
	}

	private runtimeTemplatePath(relativePath: string): string | undefined {
		const runtimeRoot = this.resolveRuntimeRoot();
		return runtimeRoot ? join(runtimeRoot, relativePath) : undefined;
	}

	private resolveRuntimeRoot(): string | undefined {
		const candidates = [
			join(this.environmentMainService.appRoot, ESPRESSIVO_RUNTIME_ROOT),
			join(this.environmentMainService.appRoot, 'resources', 'app', ESPRESSIVO_RUNTIME_ROOT)
		];

		return candidates.find(candidate => existsSync(candidate));
	}

	private projectConfigJson(projectRoot: string, now: string): string {
		return `${JSON.stringify({
			schemaVersion: 1,
			product: ESPRESSIVO_PRODUCT_NAME,
			projectRoot,
			createdAt: now,
			updatedAt: now
		}, null, 2)}\n`;
	}

	private runtimeStateJson(activeScoreStatePath: string, now: string): string {
		return `${JSON.stringify({
			schemaVersion: 1,
			previewRuntime: ESPRESSIVO_PREVIEW_API_ORIGIN,
			activeScoreStatePath,
			updatedAt: now
		}, null, 2)}\n`;
	}

	private settingsJson(now: string): string {
		return `${JSON.stringify({
			schemaVersion: 1,
			advancedMode: false,
			updatedAt: now
		}, null, 2)}\n`;
	}

	private activeScoreStateJson(activeScorePath: string, now: string): string {
		return `${JSON.stringify({
			activeKern: 'work/score.krn',
			activeKernAbsolute: activeScorePath,
			previewRuntime: ESPRESSIVO_PREVIEW_API_ORIGIN,
			updatedAt: now
		}, null, 2)}\n`;
	}

	private arrangementStateJson(now: string): string {
		return `${JSON.stringify({
			schemaVersion: 1,
			stage: 'editing',
			activeScore: 'work/score.krn',
			decisions: [],
			openQuestions: [],
			updatedAt: now
		}, null, 2)}\n`;
	}

	private memoryTemplate(): string {
		return '# Memory\n\nPersistent arranging preferences and reusable notes for this Espressivo project.\n';
	}

	private emptyScoreTemplate(): string {
		return [
			'**kern',
			'*clefG2',
			'*M4/4',
			'=1',
			'1r',
			'==',
			'*-',
			''
		].join('\n');
	}
}
