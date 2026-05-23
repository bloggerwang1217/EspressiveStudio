/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

export const ESPRESSIVO_PRODUCT_NAME = 'Espressivo Studio';
export const ESPRESSIVO_RUNTIME_ROOT = 'espressivo-runtime';
export const ESPRESSIVO_PROJECT_STATE_DIR = '.espressivo';
export const ESPRESSIVO_ACTIVE_SCORE_STATE_PATH = 'work/active-score.json';
export const ESPRESSIVO_SCORE_PREVIEW_VIEW_TYPE = 'espressivo.scorePreview';
export const ESPRESSIVO_AGENT_SETUP_VIEW_TYPE = 'espressivo.agentSetup';
export const ESPRESSIVO_PREVIEW_API_ORIGIN = 'http://127.0.0.1:4174';
export const ESPRESSIVO_PREVIEW_APP_ORIGIN = 'http://127.0.0.1:5173';
export const ESPRESSIVO_RUNTIME_MAIN_CHANNEL = 'espressivoRuntime';
export const ESPRESSIVO_PROJECT_MAIN_CHANNEL = 'espressivoProject';

export type EspressivoRuntimeStatus = 'stopped' | 'starting' | 'running' | 'failed';
export type EspressivoPreviewStatus = 'idle' | 'rendering' | 'ready' | 'validation-error' | 'render-error';
export type EspressivoAgentPluginStatus = 'installed' | 'disabled' | 'not-installed' | 'unknown';

export interface IEspressivoRuntimeStartOptions {
	readonly projectRoot?: string;
}

export interface IEspressivoRuntimeState {
	readonly status: EspressivoRuntimeStatus;
	readonly runtimeRoot: string | undefined;
	readonly previewAppRoot: string | undefined;
	readonly projectRoot: string | undefined;
	readonly activeScoreStatePath: string | undefined;
	readonly previewAppOrigin: string;
	readonly previewApiOrigin: string;
	readonly pid: number | undefined;
	readonly message: string;
}

export interface IEspressivoPreviewState {
	readonly type: 'state';
	readonly status: EspressivoPreviewStatus;
	readonly input: string;
	readonly svgUrl: string;
	readonly pagesUrl: string;
	readonly updatedAt: string | null;
	readonly message: string;
	readonly error: string | null;
	readonly changedMeasures: readonly number[];
	readonly changedMeasureIds: readonly string[];
	readonly canUndo: boolean;
	readonly canRedo: boolean;
	readonly renderId: number;
}

export interface IEspressivoActiveScoreState {
	readonly activeKern: string;
	readonly activeKernAbsolute: string;
	readonly previewRuntime: string;
	readonly updatedAt: string;
}

export interface IEspressivoFocusResult {
	readonly measures: readonly number[];
	readonly changedMeasureIds: readonly string[];
	readonly previewState: IEspressivoPreviewState;
}

export interface IEspressivoScoreCommandResult {
	readonly input: string;
	readonly output: string | undefined;
	readonly exitCode: number;
	readonly stdout: string;
	readonly stderr: string;
}

export interface IEspressivoExportResult {
	readonly input: string;
	readonly format: 'musicxml' | 'musescore';
	readonly outputDirectory: string;
	readonly files: readonly string[];
	readonly exitCode: number;
	readonly stdout: string;
	readonly stderr: string;
}

export interface IEspressivoRuntimeResult<T> {
	readonly ok: boolean;
	readonly message: string;
	readonly data?: T;
}

export interface IEspressivoAgentPluginDefinition {
	readonly id: string;
	readonly label: string;
	readonly provider: string;
	readonly openCommands: readonly string[];
}

export interface IEspressivoAgentPluginState extends IEspressivoAgentPluginDefinition {
	readonly status: EspressivoAgentPluginStatus;
	readonly version: string | undefined;
	readonly publisher: string | undefined;
	readonly signIn: 'plugin-owned' | 'not-available' | 'unknown';
	readonly message: string;
}

export const enum EspressivoCommandId {
	NewProject = 'espressivo.newProject',
	OpenProject = 'espressivo.openProject',
	ImportMuseScore = 'espressivo.importMuseScore',
	ImportMusicXML = 'espressivo.importMusicXML',
	OpenScorePreview = 'espressivo.openScorePreview',
	RenderActiveScore = 'espressivo.renderActiveScore',
	ValidateActiveScore = 'espressivo.validateActiveScore',
	FocusMeasure = 'espressivo.focusMeasure',
	UndoScoreEdit = 'espressivo.undoScoreEdit',
	RedoScoreEdit = 'espressivo.redoScoreEdit',
	ExportMusicXML = 'espressivo.exportMusicXML',
	ExportMuseScore = 'espressivo.exportMuseScore',
	ShowAgentSetup = 'espressivo.showAgentSetup',
	OpenAdvancedFileView = 'espressivo.openAdvancedFileView',
	OpenSourceScore = 'espressivo.openSourceScore'
}
