/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { createDecorator } from '../../instantiation/common/instantiation.js';
import { type IEspressivoActiveScoreState, type IEspressivoExportResult, type IEspressivoFocusResult, type IEspressivoPreviewState, type IEspressivoRuntimeResult, type IEspressivoRuntimeStartOptions, type IEspressivoRuntimeState, type IEspressivoScoreCommandResult } from './espressivo.js';

export const IEspressivoRuntimeService = createDecorator<IEspressivoRuntimeService>('espressivoRuntimeService');

export interface IEspressivoRuntimeService {
	readonly _serviceBrand: undefined;

	start(options?: IEspressivoRuntimeStartOptions): Promise<IEspressivoRuntimeState>;
	stop(): Promise<IEspressivoRuntimeState>;
	getState(): Promise<IEspressivoRuntimeState>;
	getPreviewState(): Promise<IEspressivoRuntimeResult<IEspressivoPreviewState>>;
	setActiveScore(input: string): Promise<IEspressivoRuntimeResult<IEspressivoActiveScoreState>>;
	renderActiveScore(): Promise<IEspressivoRuntimeResult<IEspressivoScoreCommandResult>>;
	validateActiveScore(): Promise<IEspressivoRuntimeResult<IEspressivoScoreCommandResult>>;
	exportMusicXML(): Promise<IEspressivoRuntimeResult<IEspressivoExportResult>>;
	exportMuseScore(): Promise<IEspressivoRuntimeResult<IEspressivoExportResult>>;
	undoScoreEdit(): Promise<IEspressivoRuntimeResult<IEspressivoPreviewState>>;
	redoScoreEdit(): Promise<IEspressivoRuntimeResult<IEspressivoPreviewState>>;
	focusMeasures(measures: readonly number[]): Promise<IEspressivoRuntimeResult<IEspressivoFocusResult>>;
}
