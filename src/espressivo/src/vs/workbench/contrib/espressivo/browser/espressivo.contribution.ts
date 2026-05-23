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
import { EspressivoCommandId, ESPRESSIVO_AGENT_SETUP_VIEW_TYPE, ESPRESSIVO_PREVIEW_API_ORIGIN, ESPRESSIVO_PREVIEW_APP_ORIGIN, ESPRESSIVO_PRODUCT_NAME, ESPRESSIVO_SCORE_PREVIEW_VIEW_TYPE, type IEspressivoAgentPluginDefinition, type IEspressivoAgentPluginState, type IEspressivoRuntimeResult } from '../../../../platform/espressivo/common/espressivo.js';
import { IEspressivoProjectService, type IEspressivoProjectResult, type IEspressivoProjectState } from '../../../../platform/espressivo/common/espressivoProject.js';
import { IEspressivoRuntimeService } from '../../../../platform/espressivo/common/espressivoRuntime.js';
import { IWorkspaceContextService } from '../../../../platform/workspace/common/workspace.js';
import { type IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { ACTIVE_GROUP, IEditorService, SIDE_GROUP } from '../../../services/editor/common/editorService.js';
import { EnablementState } from '../../../services/extensionManagement/common/extensionManagement.js';
import { IExtensionsWorkbenchService, type IExtension } from '../../extensions/common/extensions.js';
import { WebviewContentPurpose } from '../../webview/browser/webview.js';
import { type WebviewInput } from '../../webviewPanel/browser/webviewEditorInput.js';
import { IWebviewWorkbenchService } from '../../webviewPanel/browser/webviewWorkbenchService.js';

const ESPRESSIVO_CATEGORY = localize2('espressivo.category', 'Espressivo');
const ESPRESSIVO_SCORE_PREVIEW_TITLE = localize('espressivo.scorePreview.title', 'Espressivo Score Preview');
const ESPRESSIVO_AGENT_SETUP_TITLE = localize('espressivo.agentSetup.title', 'Espressivo Agent Setup');
const EXTENSION_OPEN_COMMAND = 'extension.open';
const WORKBENCH_INSTALL_EXTENSION_COMMAND = 'workbench.extensions.installExtension';
const WORKBENCH_CLOSE_PANEL_COMMAND = 'workbench.action.closePanel';
const WORKBENCH_CLOSE_SIDEBAR_COMMAND = 'workbench.action.closeSidebar';
const WORKBENCH_FOCUS_TERMINAL_COMMAND = 'workbench.action.terminal.focus';
const WORKBENCH_OPEN_EXPLORER_COMMAND = 'workbench.view.explorer';
const WORKBENCH_SHOW_EXTENSIONS_WITH_IDS_COMMAND = 'workbench.extensions.action.showExtensionsWithIds';

const ESPRESSIVO_AGENT_PLUGINS: readonly IEspressivoAgentPluginDefinition[] = [
	{
		id: 'anthropic.claude-code',
		label: 'Claude Code',
		provider: 'Anthropic',
		openCommands: []
	},
	{
		id: 'openai.chatgpt',
		label: 'Codex',
		provider: 'OpenAI',
		openCommands: ['chatgpt.openSidebar', 'chatgpt.newCodexPanel', 'chatgpt.newChat']
	}
] as const;

let scorePreviewInput: WebviewInput | undefined;
let agentSetupInput: WebviewInput | undefined;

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

			if (id === EspressivoCommandId.ShowAgentSetup) {
				void openAgentSetup(accessor);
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

interface IEspressivoAgentSetupMessage {
	readonly type?: 'refresh' | 'openPlugin' | 'openPluginPage' | 'installPlugin';
	readonly pluginId?: string;
}

async function openAgentSetup(accessor: ServicesAccessor): Promise<void> {
	const webviewWorkbenchService = accessor.get(IWebviewWorkbenchService);
	const extensionsWorkbenchService = accessor.get(IExtensionsWorkbenchService);
	const commandService = accessor.get(ICommandService);
	const notificationService = accessor.get(INotificationService);

	if (agentSetupInput && !agentSetupInput.isDisposed()) {
		webviewWorkbenchService.revealWebview(agentSetupInput, SIDE_GROUP, false);
		await updateAgentSetupWebview(agentSetupInput, extensionsWorkbenchService);
		return;
	}

	const input = webviewWorkbenchService.openWebview(
		{
			providedViewType: ESPRESSIVO_AGENT_SETUP_VIEW_TYPE,
			title: ESPRESSIVO_AGENT_SETUP_TITLE,
			options: {
				purpose: WebviewContentPurpose.CustomEditor,
				retainContextWhenHidden: true
			},
			contentOptions: {
				allowScripts: true
			},
			extension: undefined
		},
		ESPRESSIVO_AGENT_SETUP_VIEW_TYPE,
		ESPRESSIVO_AGENT_SETUP_TITLE,
		undefined,
		{ group: SIDE_GROUP, preserveFocus: false }
	);

	agentSetupInput = input;

	const disposables = new DisposableStore();
	disposables.add(input.onWillDispose(() => {
		disposables.dispose();
		if (agentSetupInput === input) {
			agentSetupInput = undefined;
		}
	}));
	disposables.add(input.webview.onMessage(event => {
		void handleAgentSetupMessage(input, extensionsWorkbenchService, commandService, notificationService, event.message as IEspressivoAgentSetupMessage);
	}));

	input.webview.setHtml(getAgentSetupHtml(undefined, localize('espressivo.agentSetup.checking', 'Checking agent plugins')));
	await updateAgentSetupWebview(input, extensionsWorkbenchService);
}

async function handleAgentSetupMessage(
	input: WebviewInput,
	extensionsWorkbenchService: IExtensionsWorkbenchService,
	commandService: ICommandService,
	notificationService: INotificationService,
	message: IEspressivoAgentSetupMessage
): Promise<void> {
	if (message.type === 'refresh') {
		await updateAgentSetupWebview(input, extensionsWorkbenchService);
		return;
	}

	if (!message.pluginId || !ESPRESSIVO_AGENT_PLUGINS.some(plugin => plugin.id === message.pluginId)) {
		return;
	}

	if (message.type === 'openPlugin') {
		await openAgentPlugin(commandService, message.pluginId);
		return;
	}

	if (message.type === 'openPluginPage') {
		await openAgentPluginPage(commandService, message.pluginId);
		return;
	}

	if (message.type === 'installPlugin') {
		await installAgentPlugin(commandService, extensionsWorkbenchService, notificationService, message.pluginId);
		await updateAgentSetupWebview(input, extensionsWorkbenchService);
	}
}

async function updateAgentSetupWebview(input: WebviewInput, extensionsWorkbenchService: IExtensionsWorkbenchService): Promise<void> {
	const states = await resolveAgentPluginStates(extensionsWorkbenchService);
	input.webview.setHtml(getAgentSetupHtml(states));
}

async function resolveAgentPluginStates(extensionsWorkbenchService: IExtensionsWorkbenchService): Promise<readonly IEspressivoAgentPluginState[]> {
	try {
		await extensionsWorkbenchService.whenInitialized;
		const installedExtensions = await extensionsWorkbenchService.queryLocal();
		return ESPRESSIVO_AGENT_PLUGINS.map(plugin => toAgentPluginState(plugin, installedExtensions.find(extension => extension.identifier.id.toLowerCase() === plugin.id)));
	} catch {
		return ESPRESSIVO_AGENT_PLUGINS.map(plugin => ({
			...plugin,
			status: 'unknown',
			version: undefined,
			publisher: undefined,
			signIn: 'unknown',
			message: localize('espressivo.agentSetup.unknown', 'Extension state could not be read from the workbench.')
		}));
	}
}

function toAgentPluginState(plugin: IEspressivoAgentPluginDefinition, extension: IExtension | undefined): IEspressivoAgentPluginState {
	if (!extension) {
		return {
			...plugin,
			status: 'not-installed',
			version: undefined,
			publisher: undefined,
			signIn: 'not-available',
			message: localize('espressivo.agentSetup.notInstalled', 'Install from a supported extension source or local VSIX.')
		};
	}

	const enabled = isEnabledExtensionState(extension.enablementState);
	return {
		...plugin,
		status: enabled ? 'installed' : 'disabled',
		version: extension.version,
		publisher: extension.publisherDisplayName || extension.publisher,
		signIn: enabled ? 'plugin-owned' : 'unknown',
		message: enabled
			? localize('espressivo.agentSetup.installed', 'Installed. Sign-in and subscription state are owned by the official plugin.')
			: localize('espressivo.agentSetup.disabled', 'Installed but currently disabled by the workbench.')
	};
}

function isEnabledExtensionState(state: EnablementState): boolean {
	return state === EnablementState.EnabledByEnvironment
		|| state === EnablementState.EnabledGlobally
		|| state === EnablementState.EnabledWorkspace;
}

async function openAgentPlugin(commandService: ICommandService, pluginId: string): Promise<void> {
	const plugin = ESPRESSIVO_AGENT_PLUGINS.find(candidate => candidate.id === pluginId);
	if (!plugin) {
		return;
	}

	for (const commandId of plugin.openCommands) {
		try {
			await commandService.executeCommand(commandId);
			return;
		} catch {
			// Agent plugin command IDs can change independently of Espressivo.
		}
	}

	await openAgentPluginPage(commandService, pluginId);
}

async function openAgentPluginPage(commandService: ICommandService, pluginId: string): Promise<void> {
	try {
		await commandService.executeCommand(EXTENSION_OPEN_COMMAND, pluginId);
	} catch {
		await runWorkbenchCommand(commandService, WORKBENCH_SHOW_EXTENSIONS_WITH_IDS_COMMAND, [pluginId]);
	}
}

async function installAgentPlugin(
	commandService: ICommandService,
	extensionsWorkbenchService: IExtensionsWorkbenchService,
	notificationService: INotificationService,
	pluginId: string
): Promise<void> {
	try {
		await commandService.executeCommand(WORKBENCH_INSTALL_EXTENSION_COMMAND, pluginId, { enable: true });
		await extensionsWorkbenchService.whenInitialized;
	} catch {
		notificationService.info(`${ESPRESSIVO_PRODUCT_NAME}: ${localize('espressivo.agentSetup.installFallback', 'Opening the extension source because direct install is unavailable.')}`);
		await openAgentPluginPage(commandService, pluginId);
	}
}

async function runWorkbenchCommand(commandService: ICommandService, commandId: string, ...args: readonly unknown[]): Promise<void> {
	try {
		await commandService.executeCommand(commandId, ...args);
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

function getAgentSetupHtml(states: readonly IEspressivoAgentPluginState[] | undefined, statusMessage?: string): string {
	const nonce = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
	const agentStates = states ?? ESPRESSIVO_AGENT_PLUGINS.map(plugin => ({
		...plugin,
		status: 'unknown',
		version: undefined,
		publisher: undefined,
		signIn: 'unknown',
		message: statusMessage ?? localize('espressivo.agentSetup.loading', 'Checking installation state.')
	}) satisfies IEspressivoAgentPluginState);

	const cards = agentStates.map(state => {
		const installed = state.status === 'installed';
		const canOpenPanel = installed && state.openCommands.length > 0;
		const needsInstall = state.status === 'not-installed' || state.status === 'unknown';
		const signIn = signInLabel(state);

		return /* html */ `
			<section class="agent-card agent-card-${escapeHtml(state.status)}">
				<div class="agent-header">
					<div>
						<h2>${escapeHtml(state.label)}</h2>
						<p class="provider">${escapeHtml(state.provider)} - ${escapeHtml(state.id)}</p>
					</div>
					<span class="badge">${escapeHtml(agentStatusLabel(state))}</span>
				</div>
				<dl>
					<div>
						<dt>Version</dt>
						<dd>${escapeHtml(state.version ?? 'Not available')}</dd>
					</div>
					<div>
						<dt>Publisher</dt>
						<dd>${escapeHtml(state.publisher ?? state.provider)}</dd>
					</div>
					<div>
						<dt>Sign-in</dt>
						<dd>${escapeHtml(signIn)}</dd>
					</div>
				</dl>
				<p class="message">${escapeHtml(state.message)}</p>
				<div class="actions">
					${canOpenPanel ? `<button data-action="openPlugin" data-plugin-id="${escapeHtml(state.id)}">Open Agent Panel</button>` : ''}
					<button data-action="openPluginPage" data-plugin-id="${escapeHtml(state.id)}">Open Plugin Page</button>
					${needsInstall ? `<button data-action="installPlugin" data-plugin-id="${escapeHtml(state.id)}">Install</button>` : ''}
				</div>
			</section>`;
	}).join('');

	return /* html */ `<!DOCTYPE html>
<html lang="en">
	<head>
		<meta charset="utf-8">
		<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
		<meta name="viewport" content="width=device-width, initial-scale=1.0">
		<title>${ESPRESSIVO_AGENT_SETUP_TITLE}</title>
		<style>
			html,
			body {
				margin: 0;
				min-height: 100%;
				background: var(--vscode-editor-background);
				color: var(--vscode-editor-foreground);
				font-family: var(--vscode-font-family);
			}

			body {
				padding: 20px;
			}

			main {
				max-width: 760px;
			}

			h1 {
				margin: 0 0 8px;
				font-size: 20px;
				font-weight: 600;
			}

			.summary {
				margin: 0 0 20px;
				color: var(--vscode-descriptionForeground);
				font-size: 13px;
				line-height: 1.5;
			}

			.agent-list {
				display: grid;
				gap: 12px;
			}

			.agent-card {
				border: 1px solid var(--vscode-panel-border);
				background: var(--vscode-sideBar-background);
				padding: 14px;
			}

			.agent-header {
				display: flex;
				align-items: flex-start;
				justify-content: space-between;
				gap: 12px;
				margin-bottom: 14px;
			}

			h2 {
				margin: 0 0 4px;
				font-size: 15px;
				font-weight: 600;
			}

			.provider,
			.message {
				margin: 0;
				color: var(--vscode-descriptionForeground);
				font-size: 12px;
				line-height: 1.45;
			}

			.badge {
				border: 1px solid var(--vscode-panel-border);
				padding: 3px 8px;
				white-space: nowrap;
				font-size: 12px;
			}

			dl {
				display: grid;
				grid-template-columns: repeat(3, minmax(0, 1fr));
				gap: 8px;
				margin: 0 0 12px;
			}

			dt {
				margin-bottom: 3px;
				color: var(--vscode-descriptionForeground);
				font-size: 11px;
			}

			dd {
				margin: 0;
				overflow-wrap: anywhere;
				font-size: 12px;
			}

			.actions {
				display: flex;
				flex-wrap: wrap;
				gap: 8px;
				margin-top: 12px;
			}

			button {
				border: 1px solid var(--vscode-button-border, transparent);
				background: var(--vscode-button-background);
				color: var(--vscode-button-foreground);
				cursor: pointer;
				font: inherit;
				font-size: 12px;
				padding: 5px 10px;
			}

			button:hover {
				background: var(--vscode-button-hoverBackground);
			}

			.footer {
				margin-top: 16px;
			}

			@media (max-width: 520px) {
				body {
					padding: 14px;
				}

				.agent-header,
				dl {
					display: block;
				}

				dl > div {
					margin-bottom: 8px;
				}
			}
		</style>
	</head>
	<body>
		<main>
			<h1>${ESPRESSIVO_AGENT_SETUP_TITLE}</h1>
			<p class="summary">Official agent plugins run their own accounts, subscriptions, and model sessions. Espressivo only checks whether the compatible plugin substrate can see them.</p>
			<div class="agent-list">
				${cards}
			</div>
			<div class="footer">
				<button data-action="refresh">Re-check</button>
			</div>
		</main>
		<script nonce="${nonce}">
			const vscode = acquireVsCodeApi();
			document.addEventListener('click', event => {
				const button = event.target.closest('button[data-action]');
				if (!button) {
					return;
				}

				vscode.postMessage({
					type: button.dataset.action,
					pluginId: button.dataset.pluginId
				});
			});
		</script>
	</body>
</html>`;
}

function agentStatusLabel(state: IEspressivoAgentPluginState): string {
	switch (state.status) {
		case 'installed':
			return localize('espressivo.agentSetup.status.installed', 'Installed');
		case 'disabled':
			return localize('espressivo.agentSetup.status.disabled', 'Disabled');
		case 'not-installed':
			return localize('espressivo.agentSetup.status.notInstalled', 'Not installed');
		default:
			return localize('espressivo.agentSetup.status.unknown', 'Unknown');
	}
}

function signInLabel(state: IEspressivoAgentPluginState): string {
	if (state.signIn === 'plugin-owned') {
		return localize('espressivo.agentSetup.signIn.pluginOwned', 'Handled by plugin');
	}

	if (state.signIn === 'not-available') {
		return localize('espressivo.agentSetup.signIn.notAvailable', 'Not available');
	}

	return localize('espressivo.agentSetup.signIn.unknown', 'Unknown');
}

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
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
