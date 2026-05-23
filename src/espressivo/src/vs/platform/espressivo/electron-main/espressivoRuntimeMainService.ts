/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { ChildProcess, spawn } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';
import { isWindows } from '../../../base/common/platform.js';
import { Disposable } from '../../../base/common/lifecycle.js';
import { IEnvironmentMainService } from '../../environment/electron-main/environmentMainService.js';
import { ILifecycleMainService } from '../../lifecycle/electron-main/lifecycleMainService.js';
import { ILogService } from '../../log/common/log.js';
import { ESPRESSIVO_PREVIEW_API_ORIGIN, ESPRESSIVO_PREVIEW_APP_ORIGIN, ESPRESSIVO_RUNTIME_ROOT, type IEspressivoRuntimeState } from '../common/espressivo.js';
import { IEspressivoRuntimeService } from '../common/espressivoRuntime.js';

export class EspressivoRuntimeMainService extends Disposable implements IEspressivoRuntimeService {

	declare readonly _serviceBrand: undefined;

	private process: ChildProcess | undefined;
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

	async start(): Promise<IEspressivoRuntimeState> {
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
			previewAppOrigin: ESPRESSIVO_PREVIEW_APP_ORIGIN,
			previewApiOrigin: ESPRESSIVO_PREVIEW_API_ORIGIN,
			pid,
			message
		};
	}
}
