/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable, DisposableStore } from '../../../../base/common/lifecycle.js';
import { localize, localize2 } from '../../../../nls.js';
import { Action2, registerAction2 } from '../../../../platform/actions/common/actions.js';
import { ServicesAccessor } from '../../../../platform/instantiation/common/instantiation.js';
import { INotificationService } from '../../../../platform/notification/common/notification.js';
import { EspressivoCommandId, ESPRESSIVO_PRODUCT_NAME } from '../../../../platform/espressivo/common/espressivo.js';
import { type IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { ACTIVE_GROUP } from '../../../services/editor/common/editorService.js';
import { WebviewContentPurpose } from '../../webview/browser/webview.js';
import { type WebviewInput } from '../../webviewPanel/browser/webviewEditorInput.js';
import { IWebviewWorkbenchService } from '../../webviewPanel/browser/webviewWorkbenchService.js';

const ESPRESSIVO_CATEGORY = localize2('espressivo.category', 'Espressivo');
const ESPRESSIVO_SCORE_PREVIEW_TITLE = localize('espressivo.scorePreview.title', 'Espressivo Score Preview');
const ESPRESSIVO_SCORE_PREVIEW_VIEW_TYPE = 'espressivo.scorePreview';

let scorePreviewInput: WebviewInput | undefined;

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

	constructor(
		@IWebviewWorkbenchService webviewWorkbenchService: IWebviewWorkbenchService
	) {
		super();

		openEspressivoScorePreview(webviewWorkbenchService);
	}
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
			if (id === EspressivoCommandId.OpenScorePreview) {
				openEspressivoScorePreview(accessor.get(IWebviewWorkbenchService));
				return;
			}

			const notificationService = accessor.get(INotificationService);
			notificationService.info(`${ESPRESSIVO_PRODUCT_NAME}: ${status}`);
		}
	});
}

function openEspressivoScorePreview(webviewWorkbenchService: IWebviewWorkbenchService): void {
	if (scorePreviewInput && !scorePreviewInput.isDisposed()) {
		webviewWorkbenchService.revealWebview(scorePreviewInput, ACTIVE_GROUP, false);
		return;
	}

	const input = webviewWorkbenchService.openWebview(
		{
			providedViewType: ESPRESSIVO_SCORE_PREVIEW_VIEW_TYPE,
			title: ESPRESSIVO_SCORE_PREVIEW_TITLE,
			options: {
				purpose: WebviewContentPurpose.CustomEditor,
				retainContextWhenHidden: true,
				tryRestoreScrollPosition: true
			},
			contentOptions: {},
			extension: undefined
		},
		ESPRESSIVO_SCORE_PREVIEW_VIEW_TYPE,
		ESPRESSIVO_SCORE_PREVIEW_TITLE,
		undefined,
		{ group: ACTIVE_GROUP, preserveFocus: false }
	);

	scorePreviewInput = input;

	const disposables = new DisposableStore();
	disposables.add(input.onWillDispose(() => {
		disposables.dispose();
		if (scorePreviewInput === input) {
			scorePreviewInput = undefined;
		}
	}));

	input.webview.setHtml(getEspressivoScorePreviewHtml());
}

function getEspressivoScorePreviewHtml(): string {
	return /* html */ `<!DOCTYPE html>
<html lang="en">
	<head>
		<meta charset="utf-8">
		<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:;">
		<meta name="viewport" content="width=device-width, initial-scale=1.0">
		<title>${ESPRESSIVO_SCORE_PREVIEW_TITLE}</title>
		<style>
			html,
			body {
				width: 100%;
				height: 100%;
				margin: 0;
				background: var(--vscode-editor-background);
				color: var(--vscode-editor-foreground);
				font-family: var(--vscode-font-family);
			}

			body {
				display: grid;
				place-items: center;
			}

			main {
				width: min(760px, calc(100vw - 64px));
				border: 1px solid var(--vscode-panel-border);
				background: var(--vscode-sideBar-background);
				padding: 28px;
			}

			h1 {
				margin: 0 0 12px;
				font-size: 22px;
				font-weight: 600;
			}

			p {
				margin: 0;
				color: var(--vscode-descriptionForeground);
				font-size: 13px;
				line-height: 1.55;
			}
		</style>
	</head>
	<body>
		<main>
			<h1>${ESPRESSIVO_SCORE_PREVIEW_TITLE}</h1>
			<p>Core workbench surface is active. Runtime-backed notation rendering will mount here.</p>
		</main>
	</body>
</html>`;
}

ESPRESSIVO_ACTIONS.forEach(registerEspressivoAction);

registerWorkbenchContribution2(
	EspressivoCoreContribution.ID,
	EspressivoCoreContribution,
	WorkbenchPhase.AfterRestored
);
