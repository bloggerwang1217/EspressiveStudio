/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { registerMainProcessRemoteService } from '../../ipc/electron-browser/services.js';
import { ESPRESSIVO_PROJECT_MAIN_CHANNEL } from '../common/espressivo.js';
import { IEspressivoProjectService } from '../common/espressivoProject.js';

registerMainProcessRemoteService(IEspressivoProjectService, ESPRESSIVO_PROJECT_MAIN_CHANNEL);
