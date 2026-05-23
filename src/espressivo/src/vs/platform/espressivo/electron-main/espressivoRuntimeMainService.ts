/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { ChildProcess, spawn } from 'child_process';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { request as httpRequest } from 'http';
import { dirname, isAbsolute, join, resolve } from 'path';
import { isWindows } from '../../../base/common/platform.js';
import { Disposable } from '../../../base/common/lifecycle.js';
import { IEnvironmentMainService } from '../../environment/electron-main/environmentMainService.js';
import { ILifecycleMainService } from '../../lifecycle/electron-main/lifecycleMainService.js';
import { ILogService } from '../../log/common/log.js';
import { ESPRESSIVO_ACTIVE_SCORE_STATE_PATH, ESPRESSIVO_PREVIEW_API_ORIGIN, ESPRESSIVO_PREVIEW_APP_ORIGIN, ESPRESSIVO_RUNTIME_ROOT, type IEspressivoActiveScoreState, type IEspressivoExportResult, type IEspressivoFocusResult, type IEspressivoPreviewState, type IEspressivoRuntimeResult, type IEspressivoRuntimeStartOptions, type IEspressivoRuntimeState, type IEspressivoScoreCommandResult } from '../common/espressivo.js';
import { IEspressivoRuntimeService } from '../common/espressivoRuntime.js';

interface IPreviewCommandResponse {
	readonly ok: boolean;
	readonly input?: string;
	readonly measures?: readonly number[];
	readonly changedMeasureIds?: readonly string[];
	readonly error?: string;
}

export class EspressivoRuntimeMainService extends Disposable implements IEspressivoRuntimeService {

	private static readonly MAX_RESTART_ATTEMPTS = 3;

	declare readonly _serviceBrand: undefined;

	private process: ChildProcess | undefined;
	private projectRoot: string | undefined;
	private restartTimer: ReturnType<typeof setTimeout> | undefined;
	private restartAttempts = 0;
	private stopping = false;
	private state: IEspressivoRuntimeState = this.createState('stopped', undefined, undefined, undefined, 'Runtime is stopped');

	constructor(
		@IEnvironmentMainService private readonly environmentMainService: IEnvironmentMainService,
		@ILifecycleMainService lifecycleMainService: ILifecycleMainService,
		@ILogService private readonly logService: ILogService
	) {
		super();

		this._register(lifecycleMainService.onWillShutdown(event => {
			event.join('join.espressivoRuntime', this.stop().then(() => undefined));
		}));
	}

	async start(options?: IEspressivoRuntimeStartOptions): Promise<IEspressivoRuntimeState> {
		const requestedProjectRoot = options?.projectRoot;
		if (requestedProjectRoot && requestedProjectRoot !== this.projectRoot) {
			const shouldRestart = this.process && this.process.exitCode === null;
			this.projectRoot = requestedProjectRoot;
			this.restartAttempts = 0;
			if (shouldRestart) {
				await this.stop();
			}
		} else if (options) {
			this.restartAttempts = 0;
		}

		this.stopping = false;
		this.clearRestartTimer();

		if (this.process && this.process.exitCode === null) {
			this.state = this.createState('running', this.state.runtimeRoot, this.state.previewAppRoot, this.process.pid, 'Runtime is already running');
			return this.state;
		}

		const roots = this.resolveRuntimeRoots();
		if (!roots) {
			this.state = this.createState('failed', undefined, undefined, undefined, `Bundled runtime not found: ${ESPRESSIVO_RUNTIME_ROOT}`);
			this.logService.warn(`[Espressivo] ${this.state.message}`);
			return this.state;
		}

		const startScript = this.resolveStartScript(roots.previewAppRoot);
		const npmCommand = isWindows ? 'npm.cmd' : 'npm';
		this.state = this.createState('starting', roots.runtimeRoot, roots.previewAppRoot, undefined, 'Starting runtime');

		try {
			const child = spawn(npmCommand, ['run', startScript], {
				cwd: roots.previewAppRoot,
				env: {
					...process.env,
					ESPRESSIVO_PROJECT_ROOT: this.projectRoot ?? roots.runtimeRoot,
					ESPRESSIVO_ACTIVE_SCORE_STATE: this.resolveActiveScoreStatePath(roots.runtimeRoot) ?? '',
					ESPRESSIVO_PREVIEW_PORT: '4174'
				},
				stdio: ['ignore', 'pipe', 'pipe'],
				windowsHide: true
			});

			this.process = child;
			child.stdout?.on('data', chunk => this.logService.trace(`[Espressivo Runtime] ${String(chunk).trim()}`));
			child.stderr?.on('data', chunk => this.logService.warn(`[Espressivo Runtime] ${String(chunk).trim()}`));
			child.once('error', error => {
				this.state = this.createState('failed', roots.runtimeRoot, roots.previewAppRoot, undefined, error.message);
				this.logService.error('[Espressivo] Runtime failed to start', error);
			});
			child.once('exit', (code, signal) => {
				if (this.process === child) {
					this.process = undefined;
					const clean = code === 0 || signal === 'SIGTERM';
					this.state = this.createState(clean ? 'stopped' : 'failed', roots.runtimeRoot, roots.previewAppRoot, undefined, `Runtime exited with code ${code ?? 'null'} signal ${signal ?? 'null'}`);
					if (!clean && !this.stopping) {
						this.scheduleRestart();
					}
				}
			});

			this.state = this.createState('running', roots.runtimeRoot, roots.previewAppRoot, child.pid, `Runtime process started with npm run ${startScript}`);
			this.logService.info(`[Espressivo] Runtime process started: pid=${child.pid}, script=${startScript}, cwd=${roots.previewAppRoot}`);
			return this.state;
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			this.state = this.createState('failed', roots.runtimeRoot, roots.previewAppRoot, undefined, message);
			this.logService.error('[Espressivo] Runtime start failed', error);
			return this.state;
		}
	}

	async stop(): Promise<IEspressivoRuntimeState> {
		this.stopping = true;
		this.clearRestartTimer();

		const child = this.process;
		this.process = undefined;

		if (child && child.exitCode === null) {
			child.kill();
		}

		this.state = this.createState('stopped', this.state.runtimeRoot, this.state.previewAppRoot, undefined, 'Runtime is stopped');
		return this.state;
	}

	async getState(): Promise<IEspressivoRuntimeState> {
		return this.state;
	}

	async getPreviewState(): Promise<IEspressivoRuntimeResult<IEspressivoPreviewState>> {
		return this.withRunningRuntime('Preview runtime state is ready', async () => this.waitForPreviewState());
	}

	async setActiveScore(input: string): Promise<IEspressivoRuntimeResult<IEspressivoActiveScoreState>> {
		return this.withRunningRuntime('Active score switched', async roots => {
			await this.waitForPreviewState();
			const response = await this.requestPreviewJson<IPreviewCommandResponse>('/input', 'POST', { input });
			if (!response.ok) {
				throw new Error(response.error ?? 'Preview runtime rejected active score input');
			}

			const activeScoreState = this.writeActiveScoreState(roots.runtimeRoot, input);
			return activeScoreState;
		});
	}

	async renderActiveScore(): Promise<IEspressivoRuntimeResult<IEspressivoScoreCommandResult>> {
		return this.withRunningRuntime('Active score rendered', async roots => {
			const previewState = await this.waitForPreviewState();
			const output = join(this.projectRoot ?? roots.runtimeRoot, 'render', 'score.svg');
			const result = await this.runRuntimeScript(roots.runtimeRoot, 'scripts/render-score', [previewState.input, output]);
			if (result.exitCode !== 0) {
				throw new Error(result.stderr || result.stdout || 'Render failed');
			}

			return result;
		});
	}

	async validateActiveScore(): Promise<IEspressivoRuntimeResult<IEspressivoScoreCommandResult>> {
		return this.withRunningRuntime('Active score validated', async roots => {
			const previewState = await this.waitForPreviewState();
			const result = await this.runRuntimeScript(roots.runtimeRoot, 'scripts/check-kern-structure', [previewState.input]);
			if (result.exitCode !== 0) {
				throw new Error(result.stderr || result.stdout || 'Validation failed');
			}

			return result;
		});
	}

	async exportMusicXML(): Promise<IEspressivoRuntimeResult<IEspressivoExportResult>> {
		return this.exportActiveScore('musicxml', 'MusicXML exported');
	}

	async exportMuseScore(): Promise<IEspressivoRuntimeResult<IEspressivoExportResult>> {
		return this.exportActiveScore('musescore', 'MuseScore file exported');
	}

	async undoScoreEdit(): Promise<IEspressivoRuntimeResult<IEspressivoPreviewState>> {
		return this.withRunningRuntime('Score undo applied', async () => {
			await this.waitForPreviewState();
			const response = await this.requestPreviewJson<IPreviewCommandResponse>('/undo', 'POST');
			if (!response.ok) {
				throw new Error(response.error ?? 'Preview runtime rejected undo');
			}

			return this.waitForPreviewState();
		});
	}

	async redoScoreEdit(): Promise<IEspressivoRuntimeResult<IEspressivoPreviewState>> {
		return this.withRunningRuntime('Score redo applied', async () => {
			await this.waitForPreviewState();
			const response = await this.requestPreviewJson<IPreviewCommandResponse>('/redo', 'POST');
			if (!response.ok) {
				throw new Error(response.error ?? 'Preview runtime rejected redo');
			}

			return this.waitForPreviewState();
		});
	}

	async focusMeasures(measures: readonly number[]): Promise<IEspressivoRuntimeResult<IEspressivoFocusResult>> {
		return this.withRunningRuntime('Score focus updated', async () => {
			await this.waitForPreviewState();
			const response = await this.requestPreviewJson<IPreviewCommandResponse>('/focus', 'POST', { measures });
			if (!response.ok) {
				throw new Error(response.error ?? 'Preview runtime rejected measure focus');
			}

			return {
				measures: response.measures ?? [],
				changedMeasureIds: response.changedMeasureIds ?? [],
				previewState: await this.waitForPreviewState()
			};
		});
	}

	private resolveRuntimeRoots(): { runtimeRoot: string; previewAppRoot: string } | undefined {
		const candidates = [
			join(this.environmentMainService.appRoot, ESPRESSIVO_RUNTIME_ROOT),
			join(this.environmentMainService.appRoot, 'resources', 'app', ESPRESSIVO_RUNTIME_ROOT)
		];

		for (const runtimeRoot of candidates) {
			const previewAppRoot = join(runtimeRoot, 'preview-app');
			if (existsSync(join(previewAppRoot, 'package.json'))) {
				return { runtimeRoot, previewAppRoot };
			}
		}

		return undefined;
	}

	private resolveStartScript(previewAppRoot: string): 'start' | 'start:production' {
		if (existsSync(join(previewAppRoot, 'dist', 'index.html'))) {
			return 'start:production';
		}

		return 'start';
	}

	private scheduleRestart(): void {
		if (this.restartTimer) {
			return;
		}

		if (this.restartAttempts >= EspressivoRuntimeMainService.MAX_RESTART_ATTEMPTS) {
			this.logService.error(`[Espressivo] Runtime restart limit reached after ${this.restartAttempts} attempts`);
			return;
		}

		this.restartAttempts++;
		const delay = Math.min(5000, 1000 * this.restartAttempts);
		this.state = this.createState('failed', this.state.runtimeRoot, this.state.previewAppRoot, undefined, `Runtime exited unexpectedly. Restarting (${this.restartAttempts}/${EspressivoRuntimeMainService.MAX_RESTART_ATTEMPTS})`);
		this.logService.warn(`[Espressivo] Runtime exited unexpectedly; restarting in ${delay}ms`);

		this.restartTimer = setTimeout(() => {
			this.restartTimer = undefined;
			if (!this.process && !this.stopping) {
				void this.start();
			}
		}, delay);
	}

	private clearRestartTimer(): void {
		if (this.restartTimer) {
			clearTimeout(this.restartTimer);
			this.restartTimer = undefined;
		}
	}

	private async withRunningRuntime<T>(successMessage: string, operation: (roots: { runtimeRoot: string; previewAppRoot: string }) => Promise<T>): Promise<IEspressivoRuntimeResult<T>> {
		const state = await this.start();
		if (state.status === 'failed' || !state.runtimeRoot || !state.previewAppRoot) {
			return { ok: false, message: state.message };
		}

		try {
			return {
				ok: true,
				message: successMessage,
				data: await operation({ runtimeRoot: state.runtimeRoot, previewAppRoot: state.previewAppRoot })
			};
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			this.logService.warn(`[Espressivo] ${message}`);
			return { ok: false, message };
		}
	}

	private async waitForPreviewState(): Promise<IEspressivoPreviewState> {
		let lastError: Error | undefined;

		for (let attempt = 0; attempt < 20; attempt++) {
			try {
				return await this.requestPreviewJson<IEspressivoPreviewState>('/state', 'GET');
			} catch (error) {
				lastError = error instanceof Error ? error : new Error(String(error));
				await this.sleep(Math.min(1200, 150 + attempt * 75));
			}
		}

		throw lastError ?? new Error('Preview runtime did not become ready');
	}

	private requestPreviewJson<T>(path: string, method: 'GET' | 'POST', payload?: unknown): Promise<T> {
		const url = new URL(path, ESPRESSIVO_PREVIEW_API_ORIGIN);
		const body = typeof payload === 'undefined' ? undefined : JSON.stringify(payload);

		return new Promise<T>((resolveRequest, rejectRequest) => {
			const request = httpRequest({
				hostname: url.hostname,
				port: Number(url.port),
				path: `${url.pathname}${url.search}`,
				method,
				headers: body
					? {
						'Content-Type': 'application/json',
						'Content-Length': Buffer.byteLength(body)
					}
					: undefined
			}, response => {
				const chunks: Buffer[] = [];

				response.on('data', chunk => chunks.push(Buffer.from(chunk)));
				response.on('end', () => {
					const responseBody = Buffer.concat(chunks).toString('utf8');
					let parsed: unknown;

					try {
						parsed = responseBody ? JSON.parse(responseBody) : {};
					} catch (error) {
						rejectRequest(error);
						return;
					}

					if (!response.statusCode || response.statusCode < 200 || response.statusCode >= 300) {
						const errorMessage = this.errorMessageFromResponse(parsed) ?? `Preview runtime returned HTTP ${response.statusCode ?? 'unknown'}`;
						rejectRequest(new Error(errorMessage));
						return;
					}

					resolveRequest(parsed as T);
				});
			});

			request.on('error', error => rejectRequest(error));
			request.setTimeout(5000, () => request.destroy(new Error('Preview runtime request timed out')));
			request.end(body);
		});
	}

	private errorMessageFromResponse(response: unknown): string | undefined {
		if (response && typeof response === 'object' && 'error' in response && typeof response.error === 'string') {
			return response.error;
		}

		return undefined;
	}

	private exportActiveScore(format: IEspressivoExportResult['format'], message: string): Promise<IEspressivoRuntimeResult<IEspressivoExportResult>> {
		return this.withRunningRuntime(message, async roots => {
			const previewState = await this.waitForPreviewState();
			const validation = await this.runRuntimeScript(roots.runtimeRoot, 'scripts/check-kern-structure', [previewState.input]);
			if (validation.exitCode !== 0) {
				throw new Error(validation.stderr || validation.stdout || 'Validation failed');
			}

			const outputDirectory = join(this.projectRoot ?? roots.runtimeRoot, 'output');
			const delivered = await this.runRuntimeScript(roots.runtimeRoot, 'scripts/deliver-score', [previewState.input, outputDirectory, 'exported', format]);
			if (delivered.exitCode !== 0) {
				throw new Error(delivered.stderr || delivered.stdout || 'Export failed');
			}

			return {
				input: previewState.input,
				format,
				outputDirectory,
				files: delivered.stdout.split(/\r?\n/).map(line => line.trim()).filter(Boolean),
				exitCode: delivered.exitCode,
				stdout: delivered.stdout,
				stderr: delivered.stderr
			};
		});
	}

	private runRuntimeScript(runtimeRoot: string, command: string, args: string[]): Promise<IEspressivoScoreCommandResult> {
		return new Promise(resolveScript => {
			let resolved = false;
			const resolveOnce = (result: IEspressivoScoreCommandResult) => {
				if (!resolved) {
					resolved = true;
					resolveScript(result);
				}
			};
			const child = spawn(command, args, {
				cwd: runtimeRoot,
				stdio: ['ignore', 'pipe', 'pipe'],
				windowsHide: true
			});
			const stdout: Buffer[] = [];
			const stderr: Buffer[] = [];

			child.stdout?.on('data', chunk => stdout.push(Buffer.from(chunk)));
			child.stderr?.on('data', chunk => stderr.push(Buffer.from(chunk)));
			child.once('error', error => {
				resolveOnce({
					input: args[0],
					output: args[1],
					exitCode: 1,
					stdout: '',
					stderr: error.message
				});
			});
			child.once('close', code => {
				resolveOnce({
					input: args[0],
					output: args[1],
					exitCode: code ?? 1,
					stdout: Buffer.concat(stdout).toString('utf8'),
					stderr: Buffer.concat(stderr).toString('utf8')
				});
			});
		});
	}

	private writeActiveScoreState(runtimeRoot: string, input: string): IEspressivoActiveScoreState {
		const activeKernAbsolute = isAbsolute(input) ? input : resolve(this.projectRoot ?? runtimeRoot, input);
		const activeScoreState: IEspressivoActiveScoreState = {
			activeKern: input,
			activeKernAbsolute,
			previewRuntime: ESPRESSIVO_PREVIEW_API_ORIGIN,
			updatedAt: new Date().toISOString()
		};

		for (const activeScoreStatePath of this.resolveActiveScoreStateTargets(runtimeRoot)) {
			mkdirSync(dirname(activeScoreStatePath), { recursive: true });
			writeFileSync(activeScoreStatePath, `${JSON.stringify(activeScoreState, null, 2)}\n`);
		}

		return activeScoreState;
	}

	private resolveActiveScoreStatePath(runtimeRoot: string | undefined): string | undefined {
		const root = this.projectRoot ?? runtimeRoot;
		return root ? join(root, ESPRESSIVO_ACTIVE_SCORE_STATE_PATH) : undefined;
	}

	private resolveActiveScoreStateTargets(runtimeRoot: string): string[] {
		const targets = new Set<string>();
		targets.add(join(runtimeRoot, ESPRESSIVO_ACTIVE_SCORE_STATE_PATH));

		if (this.projectRoot) {
			targets.add(join(this.projectRoot, ESPRESSIVO_ACTIVE_SCORE_STATE_PATH));
		}

		return [...targets];
	}

	private sleep(duration: number): Promise<void> {
		return new Promise(resolveSleep => setTimeout(resolveSleep, duration));
	}

	private createState(
		status: IEspressivoRuntimeState['status'],
		runtimeRoot: string | undefined,
		previewAppRoot: string | undefined,
		pid: number | undefined,
		message: string
	): IEspressivoRuntimeState {
		return {
			status,
			runtimeRoot,
			previewAppRoot,
			projectRoot: this.projectRoot,
			activeScoreStatePath: this.resolveActiveScoreStatePath(runtimeRoot),
			previewAppOrigin: ESPRESSIVO_PREVIEW_APP_ORIGIN,
			previewApiOrigin: ESPRESSIVO_PREVIEW_API_ORIGIN,
			pid,
			message
		};
	}
}
