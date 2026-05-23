/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../base/common/lifecycle.js';
import { localize, localize2 } from '../../../../nls.js';
import { Action2, registerAction2 } from '../../../../platform/actions/common/actions.js';
import { ServicesAccessor } from '../../../../platform/instantiation/common/instantiation.js';
import { INotificationService } from '../../../../platform/notification/common/notification.js';
import { EspressivoCommandId, ESPRESSIVO_PRODUCT_NAME } from '../../../../platform/espressivo/common/espressivo.js';
import { type IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';

const ESPRESSIVO_CATEGORY = localize2('espressivo.category', 'Espressivo');

const ESPRESSIVO_ACTIONS = [
	{
		id: EspressivoCommandId.NewProject,
		title: localize2('espressivo.newProject', 'Espressivo: New Project'),
		status: localize('espressivo.newProject.status', 'project creation will be handled by the core project service.')
	},
	{
		id: EspressivoCommandId.OpenProject,
		title: localize2('espressivo.openProject', 'Espressivo: Open Project'),
		status: localize('espressivo.openProject.status', 'project opening will be handled by the core project service.')
	},
	{
		id: EspressivoCommandId.ImportMuseScore,
		title: localize2('espressivo.importMuseScore', 'Espressivo: Import MuseScore'),
		status: localize('espressivo.importMuseScore.status', 'MuseScore import will be handled by the core import workflow.')
	},
	{
		id: EspressivoCommandId.ImportMusicXML,
		title: localize2('espressivo.importMusicXML', 'Espressivo: Import MusicXML'),
		status: localize('espressivo.importMusicXML.status', 'MusicXML import will be handled by the core import workflow.')
	},
	{
		id: EspressivoCommandId.OpenScorePreview,
		title: localize2('espressivo.openScorePreview', 'Espressivo: Open Score Preview'),
		status: localize('espressivo.openScorePreview.status', 'score preview will be opened by the core workbench service.')
	},
	{
		id: EspressivoCommandId.RenderActiveScore,
		title: localize2('espressivo.renderActiveScore', 'Espressivo: Render Active Score'),
		status: localize('espressivo.renderActiveScore.status', 'active score rendering will be handled by the core runtime service.')
	},
	{
		id: EspressivoCommandId.ValidateActiveScore,
		title: localize2('espressivo.validateActiveScore', 'Espressivo: Validate Active Score'),
		status: localize('espressivo.validateActiveScore.status', 'active score validation will be handled by the core runtime service.')
	},
	{
		id: EspressivoCommandId.FocusMeasure,
		title: localize2('espressivo.focusMeasure', 'Espressivo: Focus Measure'),
		status: localize('espressivo.focusMeasure.status', 'measure focus will be handled by the score preview service.')
	},
	{
		id: EspressivoCommandId.UndoScoreEdit,
		title: localize2('espressivo.undoScoreEdit', 'Espressivo: Undo Score Edit'),
		status: localize('espressivo.undoScoreEdit.status', 'score undo will be handled by runtime history.')
	},
	{
		id: EspressivoCommandId.RedoScoreEdit,
		title: localize2('espressivo.redoScoreEdit', 'Espressivo: Redo Score Edit'),
		status: localize('espressivo.redoScoreEdit.status', 'score redo will be handled by runtime history.')
	},
	{
		id: EspressivoCommandId.ExportMusicXML,
		title: localize2('espressivo.exportMusicXML', 'Espressivo: Export MusicXML'),
		status: localize('espressivo.exportMusicXML.status', 'MusicXML export will be handled by the core export workflow.')
	},
	{
		id: EspressivoCommandId.ExportMuseScore,
		title: localize2('espressivo.exportMuseScore', 'Espressivo: Export MuseScore'),
		status: localize('espressivo.exportMuseScore.status', 'MuseScore export will be handled by the core export workflow.')
	},
	{
		id: EspressivoCommandId.ShowAgentSetup,
		title: localize2('espressivo.showAgentSetup', 'Espressivo: Show Agent Setup'),
		status: localize('espressivo.showAgentSetup.status', 'agent plugin setup will be handled by the core setup view.')
	},
	{
		id: EspressivoCommandId.OpenAdvancedFileView,
		title: localize2('espressivo.openAdvancedFileView', 'Espressivo: Open Advanced File View'),
		status: localize('espressivo.openAdvancedFileView.status', 'advanced file view will be handled by the core advanced-mode policy.')
	},
	{
		id: EspressivoCommandId.OpenSourceScore,
		title: localize2('espressivo.openSourceScore', 'Espressivo: Open Source Score'),
		status: localize('espressivo.openSourceScore.status', 'source score opening will be handled by the core project service.')
	}
] as const;

export class EspressivoCoreContribution extends Disposable implements IWorkbenchContribution {

	static readonly ID = 'workbench.contrib.espressivo.core';
}

function registerEspressivoAction({ id, title, status }: typeof ESPRESSIVO_ACTIONS[number]) {
	registerAction2(class extends Action2 {

		constructor() {
			super({
				id,
				title,
				category: ESPRESSIVO_CATEGORY,
				f1: true
			});
		}

		run(accessor: ServicesAccessor): void {
			const notificationService = accessor.get(INotificationService);
			notificationService.info(`${ESPRESSIVO_PRODUCT_NAME}: ${status}`);
		}
	});
}

ESPRESSIVO_ACTIONS.forEach(registerEspressivoAction);

registerWorkbenchContribution2(
	EspressivoCoreContribution.ID,
	EspressivoCoreContribution,
	WorkbenchPhase.AfterRestored
);
