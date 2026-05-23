/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { registerMainProcessRemoteService } from '../../ipc/electron-browser/services.js';
import { ESPRESSIVO_RUNTIME_MAIN_CHANNEL } from '../common/espressivo.js';
import { IEspressivoRuntimeService } from '../common/espressivoRuntime.js';

registerMainProcessRemoteService(IEspressivoRuntimeService, ESPRESSIVO_RUNTIME_MAIN_CHANNEL);
