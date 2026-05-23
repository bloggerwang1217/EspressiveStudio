/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../base/common/lifecycle.js';
import { type IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';

export class EspressivoCoreContribution extends Disposable implements IWorkbenchContribution {

	static readonly ID = 'workbench.contrib.espressivo.core';
}

registerWorkbenchContribution2(
	EspressivoCoreContribution.ID,
	EspressivoCoreContribution,
	WorkbenchPhase.AfterRestored
);
