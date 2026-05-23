/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable, DisposableStore } from '../../../../base/common/lifecycle.js';
import { Schemas } from '../../../../base/common/network.js';
import { URI } from '../../../../base/common/uri.js';
import { localize, localize2 } from '../../../../nls.js';
import { Action2, registerAction2 } from '../../../../platform/actions/common/actions.js';
import { ICommandService } from '../../../../platform/commands/common/commands.js';
import { ServicesAccessor } from '../../../../platform/instantiation/common/instantiation.js';
import { INotificationService } from '../../../../platform/notification/common/notification.js';
import { IQuickInputService } from '../../../../platform/quickinput/common/quickInput.js';
import { EspressivoCommandId, ESPRESSIVO_PREVIEW_API_ORIGIN, ESPRESSIVO_PREVIEW_APP_ORIGIN, ESPRESSIVO_PRODUCT_NAME, ESPRESSIVO_SCORE_PREVIEW_VIEW_TYPE, type IEspressivoRuntimeResult } from '../../../../platform/espressivo/common/espressivo.js';
import { IEspressivoProjectService, type IEspressivoProjectResult, type IEspressivoProjectState } from '../../../../platform/espressivo/common/espressivoProject.js';
import { IEspressivoRuntimeService } from '../../../../platform/espressivo/common/espressivoRuntime.js';
import { IWorkspaceContextService } from '../../../../platform/workspace/common/workspace.js';
import { type IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { ACTIVE_GROUP, IEditorService, SIDE_GROUP } from '../../../services/editor/common/editorService.js';
import { WebviewContentPurpose } from '../../webview/browser/webview.js';
import { type WebviewInput } from '../../webviewPanel/browser/webviewEditorInput.js';
import { IWebviewWorkbenchService } from '../../webviewPanel/browser/webviewWorkbenchService.js';

const ESPRESSIVO_CATEGORY = localize2('espressivo.category', 'Espressivo');
const ESPRESSIVO_SCORE_PREVIEW_TITLE = localize('espressivo.scorePreview.title', 'Espressivo Score Preview');
const WORKBENCH_CLOSE_PANEL_COMMAND = 'workbench.action.closePanel';
const WORKBENCH_CLOSE_SIDEBAR_COMMAND = 'workbench.action.closeSidebar';
const WORKBENCH_FOCUS_TERMINAL_COMMAND = 'workbench.action.terminal.focus';
const WORKBENCH_OPEN_EXPLORER_COMMAND = 'workbench.view.explorer';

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
		@IWebviewWorkbenchService webviewWorkbenchService: IWebviewWorkbenchService,
		@IEspressivoProjectService espressivoProjectService: IEspressivoProjectService,
		@IEspressivoRuntimeService espressivoRuntimeService: IEspressivoRuntimeService,
		@INotificationService notificationService: INotificationService,
		@IWorkspaceContextService workspaceContextService: IWorkspaceContextService,
		@ICommandService commandService: ICommandService
	) {
		super();

		void prepareEspressivoProjectAndRuntime(
			espressivoProjectService,
			espressivoRuntimeService,
			notificationService,
			resolveEspressivoProjectRoot(workspaceContextService)
		);
		openEspressivoScorePreview(webviewWorkbenchService);
		hideInheritedCodeWorkbench(commandService);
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

		run(accessor: ServicesAccessor, ...args: unknown[]): void {
			if (id === EspressivoCommandId.OpenScorePreview) {
				void prepareEspressivoProjectAndRuntime(
					accessor.get(IEspressivoProjectService),
					accessor.get(IEspressivoRuntimeService),
					accessor.get(INotificationService),
					resolveEspressivoProjectRoot(accessor.get(IWorkspaceContextService))
				);
				openEspressivoScorePreview(accessor.get(IWebviewWorkbenchService));
				return;
			}

			if (id === EspressivoCommandId.NewProject || id === EspressivoCommandId.OpenProject) {
				void promptForProjectRoot(accessor);
				return;
			}

			if (id === EspressivoCommandId.UndoScoreEdit) {
				void showRuntimeResult(accessor.get(INotificationService), accessor.get(IEspressivoRuntimeService).undoScoreEdit());
				return;
			}

			if (id === EspressivoCommandId.RedoScoreEdit) {
				void showRuntimeResult(accessor.get(INotificationService), accessor.get(IEspressivoRuntimeService).redoScoreEdit());
				return;
			}

			if (id === EspressivoCommandId.FocusMeasure) {
				void focusMeasure(accessor, args);
				return;
			}

			if (id === EspressivoCommandId.RenderActiveScore) {
				void showRuntimeResult(accessor.get(INotificationService), accessor.get(IEspressivoRuntimeService).renderActiveScore());
				return;
			}

			if (id === EspressivoCommandId.ValidateActiveScore) {
				void showRuntimeResult(accessor.get(INotificationService), accessor.get(IEspressivoRuntimeService).validateActiveScore());
				return;
			}

			if (id === EspressivoCommandId.ExportMusicXML) {
				void showRuntimeResult(accessor.get(INotificationService), accessor.get(IEspressivoRuntimeService).exportMusicXML());
				return;
			}

			if (id === EspressivoCommandId.ExportMuseScore) {
				void showRuntimeResult(accessor.get(INotificationService), accessor.get(IEspressivoRuntimeService).exportMuseScore());
				return;
			}

			if (id === EspressivoCommandId.OpenSourceScore) {
				void openSourceScore(accessor);
				return;
			}

			if (id === EspressivoCommandId.OpenAdvancedFileView) {
				void openAdvancedFileView(accessor);
				return;
			}

			const notificationService = accessor.get(INotificationService);
			notificationService.info(`${ESPRESSIVO_PRODUCT_NAME}: ${status}`);
		}
	});
}

function hideInheritedCodeWorkbench(commandService: ICommandService): void {
	void runWorkbenchCommand(commandService, WORKBENCH_CLOSE_SIDEBAR_COMMAND);
	void runWorkbenchCommand(commandService, WORKBENCH_CLOSE_PANEL_COMMAND);
}

async function openAdvancedFileView(accessor: ServicesAccessor): Promise<void> {
	const commandService = accessor.get(ICommandService);
	await runWorkbenchCommand(commandService, WORKBENCH_OPEN_EXPLORER_COMMAND);
	await openSourceScore(accessor);
	await runWorkbenchCommand(commandService, WORKBENCH_FOCUS_TERMINAL_COMMAND);
}

async function runWorkbenchCommand(commandService: ICommandService, commandId: string): Promise<void> {
	try {
		await commandService.executeCommand(commandId);
	} catch {
		// Espressivo treats inherited workbench views as optional advanced-mode affordances.
	}
}

async function prepareEspressivoProjectAndRuntime(
	espressivoProjectService: IEspressivoProjectService,
	espressivoRuntimeService: IEspressivoRuntimeService,
	notificationService: INotificationService,
	projectRoot: string | undefined
): Promise<void> {
	let runtimeProjectRoot = projectRoot;

	if (projectRoot) {
		const projectResult = await espressivoProjectService.ensureProject(projectRoot);
		if (projectResult.ok && projectResult.data) {
			runtimeProjectRoot = projectResult.data.projectRoot;
		} else {
			notificationService.warn(`${ESPRESSIVO_PRODUCT_NAME}: ${projectResult.message}`);
		}
	}

	const state = await espressivoRuntimeService.start({ projectRoot: runtimeProjectRoot });
	if (state.status === 'failed') {
		notificationService.warn(`${ESPRESSIVO_PRODUCT_NAME}: ${state.message}`);
	}
}

async function promptForProjectRoot(accessor: ServicesAccessor): Promise<void> {
	const workspaceContextService = accessor.get(IWorkspaceContextService);
	const notificationService = accessor.get(INotificationService);
	const projectRoot = await accessor.get(IQuickInputService).input({
		value: resolveEspressivoProjectRoot(workspaceContextService) ?? '',
		placeHolder: localize('espressivo.projectRoot.placeholder', 'Absolute path to an Espressivo project folder'),
		prompt: localize('espressivo.projectRoot.prompt', 'Create or open an Espressivo project folder')
	});

	if (!projectRoot) {
		return;
	}

	const result = await accessor.get(IEspressivoProjectService).ensureProject(projectRoot);
	showProjectResult(notificationService, result);
	if (result.ok && result.data) {
		await prepareEspressivoProjectAndRuntime(
			accessor.get(IEspressivoProjectService),
			accessor.get(IEspressivoRuntimeService),
			notificationService,
			result.data.projectRoot
		);
	}
}

function showProjectResult(notificationService: INotificationService, result: IEspressivoProjectResult<IEspressivoProjectState>): void {
	if (!result.ok || !result.data) {
		notificationService.warn(`${ESPRESSIVO_PRODUCT_NAME}: ${result.message}`);
		return;
	}

	const created = result.data.createdFiles.length + result.data.copiedTemplateFiles.length;
	notificationService.info(`${ESPRESSIVO_PRODUCT_NAME}: ${created} project files prepared`);
}

function resolveEspressivoProjectRoot(workspaceContextService: IWorkspaceContextService): string | undefined {
	const workspaceFolder = workspaceContextService.getWorkspace().folders[0];
	if (workspaceFolder?.uri.scheme === Schemas.file) {
		return workspaceFolder.uri.fsPath;
	}

	return undefined;
}

async function focusMeasure(accessor: ServicesAccessor, args: readonly unknown[]): Promise<void> {
	const notificationService = accessor.get(INotificationService);
	const measureArg = args.find(arg => typeof arg === 'number' || typeof arg === 'string');
	let measures = parseMeasures(measureArg);

	if (measures.length === 0) {
		const input = await accessor.get(IQuickInputService).input({
			placeHolder: localize('espressivo.focusMeasure.placeholder', 'Measure number, for example 12 or 12, 13'),
			prompt: localize('espressivo.focusMeasure.prompt', 'Focus rendered score measures')
		});

		measures = parseMeasures(input);
	}

	if (measures.length === 0) {
		return;
	}

	await showRuntimeResult(notificationService, accessor.get(IEspressivoRuntimeService).focusMeasures(measures));
}

async function openSourceScore(accessor: ServicesAccessor): Promise<void> {
	const notificationService = accessor.get(INotificationService);
	const previewStateResult = await accessor.get(IEspressivoRuntimeService).getPreviewState();
	if (!previewStateResult.ok || !previewStateResult.data) {
		notificationService.warn(`${ESPRESSIVO_PRODUCT_NAME}: ${previewStateResult.message}`);
		return;
	}

	await accessor.get(IEditorService).openEditor({
		resource: URI.file(previewStateResult.data.input),
		options: { pinned: true }
	}, SIDE_GROUP);
}

function parseMeasures(value: unknown): number[] {
	if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
		return [value];
	}

	if (typeof value !== 'string') {
		return [];
	}

	return value
		.split(/[\s,]+/)
		.map(candidate => Number(candidate.trim()))
		.filter(candidate => Number.isInteger(candidate) && candidate > 0);
}

async function showRuntimeResult<T>(notificationService: INotificationService, resultPromise: Promise<IEspressivoRuntimeResult<T>>): Promise<void> {
	const result = await resultPromise;
	if (result.ok) {
		const exportedFiles = exportedFileSummary(result.data);
		notificationService.info(`${ESPRESSIVO_PRODUCT_NAME}: ${exportedFiles ? `${result.message}: ${exportedFiles}` : result.message}`);
		return;
	}

	notificationService.warn(`${ESPRESSIVO_PRODUCT_NAME}: ${result.message}`);
}

function exportedFileSummary(data: unknown): string | undefined {
	if (!data || typeof data !== 'object' || !('files' in data) || !Array.isArray(data.files)) {
		return undefined;
	}

	return data.files.join(', ');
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
			contentOptions: {
				allowScripts: true
			},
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
	const nonce = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

	return /* html */ `<!DOCTYPE html>
<html lang="en">
	<head>
		<meta charset="utf-8">
		<meta http-equiv="Content-Security-Policy" content="default-src 'none'; frame-src ${ESPRESSIVO_PREVIEW_APP_ORIGIN}; connect-src ${ESPRESSIVO_PREVIEW_API_ORIGIN} ${ESPRESSIVO_PREVIEW_APP_ORIGIN}; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src data: blob: ${ESPRESSIVO_PREVIEW_API_ORIGIN} ${ESPRESSIVO_PREVIEW_APP_ORIGIN};">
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

			body,
			.runtime-frame {
				overflow: hidden;
			}

			.runtime-frame {
				width: 100%;
				height: 100%;
				border: 0;
			}

			.status {
				position: absolute;
				inset: 0;
				display: grid;
				place-items: center;
				padding: 24px;
				background: var(--vscode-editor-background);
				transition: opacity 160ms ease;
			}

			.status.loaded {
				pointer-events: none;
				opacity: 0;
			}

			.status-card {
				max-width: 520px;
				border: 1px solid var(--vscode-panel-border);
				background: var(--vscode-sideBar-background);
				padding: 20px;
			}

			.status-title {
				margin: 0 0 8px;
				font-size: 16px;
				font-weight: 600;
			}

			.status-detail {
				margin: 0;
				color: var(--vscode-descriptionForeground);
				font-size: 13px;
				line-height: 1.55;
			}
		</style>
	</head>
	<body>
		<iframe
			id="runtime"
			class="runtime-frame"
			title="${ESPRESSIVO_SCORE_PREVIEW_TITLE}"
			sandbox="allow-scripts allow-same-origin"
		></iframe>
		<div id="status" class="status">
			<div class="status-card">
				<p class="status-title">${ESPRESSIVO_SCORE_PREVIEW_TITLE}</p>
				<p class="status-detail" id="status-detail">Starting preview runtime</p>
			</div>
		</div>
		<script nonce="${nonce}">
			const frame = document.getElementById('runtime');
			const status = document.getElementById('status');
			const statusDetail = document.getElementById('status-detail');
			const previewApiOrigin = '${ESPRESSIVO_PREVIEW_API_ORIGIN}';
			const previewAppOrigin = '${ESPRESSIVO_PREVIEW_APP_ORIGIN}';
			let mounted = false;
			let attempts = 0;

			function setStatus(message) {
				statusDetail.textContent = message;
			}

			frame.addEventListener('load', () => {
				status.classList.add('loaded');
			});

			async function waitForRuntime() {
				if (mounted) {
					return;
				}

				attempts += 1;

				try {
					const stateResponse = await fetch(previewApiOrigin + '/state', { cache: 'no-store' });
					if (!stateResponse.ok) {
						throw new Error('Runtime state returned HTTP ' + stateResponse.status);
					}

					const state = await stateResponse.json();
					setStatus(state.message ? 'Runtime: ' + state.message : 'Runtime is ready');

					await fetch(previewAppOrigin, { cache: 'no-store', mode: 'no-cors' });
					mounted = true;
					setStatus('Opening score preview');
					frame.src = previewAppOrigin;
				} catch (error) {
					const retryDelay = Math.min(3000, 700 + attempts * 250);
					setStatus('Waiting for preview runtime at ' + previewAppOrigin);
					setTimeout(waitForRuntime, retryDelay);
				}
			}

			waitForRuntime();
		</script>
	</body>
</html>`;
}

ESPRESSIVO_ACTIONS.forEach(registerEspressivoAction);

registerWorkbenchContribution2(
	EspressivoCoreContribution.ID,
	EspressivoCoreContribution,
	WorkbenchPhase.AfterRestored
);
