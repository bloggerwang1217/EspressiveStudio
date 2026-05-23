/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

export const ESPRESSIVO_PRODUCT_NAME = 'Espressivo Studio';
export const ESPRESSIVO_RUNTIME_ROOT = 'espressivo-runtime';
export const ESPRESSIVO_PROJECT_STATE_DIR = '.espressivo';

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
