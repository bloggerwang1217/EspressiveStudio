/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { createDecorator } from '../../instantiation/common/instantiation.js';

export const IEspressivoProjectService = createDecorator<IEspressivoProjectService>('espressivoProjectService');

export interface IEspressivoProjectState {
	readonly projectRoot: string;
	readonly projectConfigPath: string;
	readonly runtimeStatePath: string;
	readonly settingsPath: string;
	readonly activeScoreStatePath: string;
	readonly activeScorePath: string;
	readonly createdFiles: readonly string[];
	readonly createdDirectories: readonly string[];
	readonly copiedTemplateFiles: readonly string[];
	readonly missingTemplateFiles: readonly string[];
}

export interface IEspressivoProjectResult<T> {
	readonly ok: boolean;
	readonly message: string;
	readonly data?: T;
}

export interface IEspressivoProjectService {
	readonly _serviceBrand: undefined;

	ensureProject(projectRoot: string): Promise<IEspressivoProjectResult<IEspressivoProjectState>>;
}
