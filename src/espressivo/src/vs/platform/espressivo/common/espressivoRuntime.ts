/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { createDecorator } from '../../instantiation/common/instantiation.js';
import { type IEspressivoRuntimeState } from './espressivo.js';

export const IEspressivoRuntimeService = createDecorator<IEspressivoRuntimeService>('espressivoRuntimeService');

export interface IEspressivoRuntimeService {
	readonly _serviceBrand: undefined;

	start(): Promise<IEspressivoRuntimeState>;
	stop(): Promise<IEspressivoRuntimeState>;
	getState(): Promise<IEspressivoRuntimeState>;
}
