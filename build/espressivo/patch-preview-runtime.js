#!/usr/bin/env node
/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Espressivo.
 *  Licensed under the MIT License. See LICENSE in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

const fs = require('fs');

const file = process.argv[2];
if (!file) {
	console.error('Usage: patch-preview-runtime.js <preview-server.ts>');
	process.exit(2);
}

if (!fs.existsSync(file)) {
	process.exit(0);
}

let source = fs.readFileSync(file, 'utf8');
if (source.includes('ESPRESSIVO_PROJECT_ROOT')) {
	process.exit(0);
}

function replaceOnce(before, after) {
	if (!source.includes(before)) {
		console.error(`Preview runtime patch target not found: ${before}`);
		process.exit(1);
	}

	source = source.replace(before, after);
}

replaceOnce(
	'const repoRoot = path.resolve(import.meta.dirname, "../..");\nconst activeScoreStatePath = path.join(repoRoot, "work/active-score.json");',
	[
		'const runtimeRoot = path.resolve(import.meta.dirname, "../..");',
		'const projectRoot = path.resolve(process.env.ESPRESSIVO_PROJECT_ROOT ?? runtimeRoot);',
		'const activeScoreStatePath = process.env.ESPRESSIVO_ACTIVE_SCORE_STATE',
		'  ? path.resolve(process.env.ESPRESSIVO_ACTIVE_SCORE_STATE)',
		'  : path.join(projectRoot, "work/active-score.json");'
	].join('\n')
);
replaceOnce('if (activeScore.activeKern) return path.resolve(repoRoot, activeScore.activeKern);', 'if (activeScore.activeKern) return path.resolve(projectRoot, activeScore.activeKern);');
replaceOnce('return path.join(repoRoot, "work/score.krn");', 'return path.join(projectRoot, "work/score.krn");');
replaceOnce('const renderDir = path.join(repoRoot, "render");', 'const renderDir = path.join(projectRoot, "render");');
replaceOnce('return path.relative(repoRoot, file).replace(/[^A-Za-z0-9._-]+/g, "__");', 'return path.relative(projectRoot, file).replace(/[^A-Za-z0-9._-]+/g, "__");');
replaceOnce('input: path.relative(repoRoot, input),', 'input: path.relative(projectRoot, input),');
replaceOnce('input: path.relative(repoRoot, input),', 'input: path.relative(projectRoot, input),');
replaceOnce('input: path.relative(repoRoot, input),', 'input: path.relative(projectRoot, input),');
replaceOnce('historyDir = path.join(repoRoot, "work/history", historyKey(input));', 'historyDir = path.join(projectRoot, "work/history", historyKey(input));');
replaceOnce('const resolved = path.resolve(repoRoot, nextInput);', 'const resolved = path.resolve(projectRoot, nextInput);');
replaceOnce('message: `Watching ${path.relative(repoRoot, input)}`,', 'message: `Watching ${path.relative(projectRoot, input)}`,');
replaceOnce('const child = spawn(command, args, { cwd: repoRoot });', 'const child = spawn(command, args, { cwd: runtimeRoot });');

if (source.includes('repoRoot')) {
	console.error('Preview runtime patch left repoRoot references behind');
	process.exit(1);
}

fs.writeFileSync(file, source);
