#!/usr/bin/env bash
# shellcheck disable=SC1091,2154

set -e

if [[ "${VSCODE_QUALITY}" == "insider" ]]; then
  cp -rp src/insider/* vscode/
else
  cp -rp src/stable/* vscode/
fi

if [[ -d "src/espressivo" ]]; then
  cp -rp src/espressivo/* vscode/
fi

ESPRESSIVO_RUNTIME_SOURCE="${ESPRESSIVO_RUNTIME_SOURCE:-../espress.}"
if [[ -d "${ESPRESSIVO_RUNTIME_SOURCE}" ]]; then
  mkdir -p vscode/resources/app/espressivo-runtime
  cp -Rp "${ESPRESSIVO_RUNTIME_SOURCE}/." vscode/resources/app/espressivo-runtime/
  rm -rf \
    vscode/resources/app/espressivo-runtime/.git \
    vscode/resources/app/espressivo-runtime/node_modules

  espressivoPreviewApp="vscode/resources/app/espressivo-runtime/preview-app"
  espressivoPreviewPackage="${espressivoPreviewApp}/package.json"
  espressivoPreviewServer="${espressivoPreviewApp}/server/preview-server.ts"
  if [[ -f "${espressivoPreviewServer}" ]]; then
    node build/espressivo/patch-preview-runtime.js "${espressivoPreviewServer}"
  fi
  if [[ -f "${espressivoPreviewPackage}" ]]; then
    node - "${espressivoPreviewPackage}" <<'NODE'
const fs = require('fs');
const packagePath = process.argv[2];
const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
pkg.scripts = {
  ...pkg.scripts,
  build: pkg.scripts?.build ?? 'vite build',
  preview: pkg.scripts?.preview ?? 'vite preview --host 127.0.0.1 --port 5173 --strictPort',
  'start:production': pkg.scripts?.['start:production'] ?? 'concurrently -n server,preview -c cyan,magenta "npm run server" "npm run preview"',
};
fs.writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);
NODE

    if [[ -d "${espressivoPreviewApp}/node_modules" && ! -f "${espressivoPreviewApp}/dist/index.html" ]]; then
      npm --prefix "${espressivoPreviewApp}" run build
    fi
  fi
fi

cp -f LICENSE vscode/LICENSE.txt

cd vscode || { echo "'vscode' dir not found"; exit 1; }

# rm -rf extensions/copilot

{ set +x; } 2>/dev/null

# {{{ product.json
cp product.json{,.bak}

setpath() {
  local jsonTmp
  { set +x; } 2>/dev/null
  jsonTmp=$( jq --arg 'value' "${3}" "setpath(path(.${2}); \$value)" "${1}.json" )
  echo "${jsonTmp}" > "${1}.json"
  set -x
}

setpath_json() {
  local jsonTmp
  { set +x; } 2>/dev/null
  jsonTmp=$( jq --argjson 'value' "${3}" "setpath(path(.${2}); \$value)" "${1}.json" )
  echo "${jsonTmp}" > "${1}.json"
  set -x
}

setpath "product" "checksumFailMoreInfoUrl" "https://github.com/${GH_REPO_PATH}/issues/new"
setpath "product" "documentationUrl" "https://github.com/${GH_REPO_PATH}/blob/master/docs/espressivo-studio-vscodium-spec.md"
setpath_json "product" "extensionsGallery" '{"serviceUrl": "https://open-vsx.org/vscode/gallery", "itemUrl": "https://open-vsx.org/vscode/item", "latestUrlTemplate": "https://open-vsx.org/vscode/gallery/{publisher}/{name}/latest", "controlUrl": "https://raw.githubusercontent.com/EclipseFdn/publish-extensions/refs/heads/master/extension-control/extensions.json"}'

setpath "product" "introductoryVideosUrl" ""
setpath "product" "keyboardShortcutsUrlLinux" "https://github.com/${GH_REPO_PATH}/blob/master/docs/usage.md"
setpath "product" "keyboardShortcutsUrlMac" "https://github.com/${GH_REPO_PATH}/blob/master/docs/usage.md"
setpath "product" "keyboardShortcutsUrlWin" "https://github.com/${GH_REPO_PATH}/blob/master/docs/usage.md"
setpath "product" "licenseUrl" "https://github.com/${GH_REPO_PATH}/blob/master/LICENSE"
setpath_json "product" "linkProtectionTrustedDomains" '["https://open-vsx.org"]'
setpath "product" "releaseNotesUrl" "https://github.com/${GH_REPO_PATH}/releases"
setpath "product" "reportIssueUrl" "https://github.com/${GH_REPO_PATH}/issues/new"
setpath "product" "requestFeatureUrl" "https://github.com/${GH_REPO_PATH}/issues/new"
setpath "product" "tipsAndTricksUrl" "https://github.com/${GH_REPO_PATH}/blob/master/docs/getting-started.md"
setpath "product" "twitterUrl" ""

if [[ "${DISABLE_UPDATE}" != "yes" ]]; then
  setpath "product" "updateUrl" "https://raw.githubusercontent.com/${ORG_NAME}/versions/refs/heads/master"

  if [[ "${VSCODE_QUALITY}" == "insider" ]]; then
    setpath "product" "downloadUrl" "https://github.com/${ASSETS_REPOSITORY}/releases"
  else
    setpath "product" "downloadUrl" "https://github.com/${ASSETS_REPOSITORY}/releases"
  fi

  # if [[ "${OS_NAME}" == "windows" ]]; then
  #   setpath_json "product" "win32VersionedUpdate" "true"
  # fi
fi

if [[ "${VSCODE_QUALITY}" == "insider" ]]; then
  setpath "product" "nameShort" "Espressivo Studio - Insiders"
  setpath "product" "nameLong" "Espressivo Studio - Insiders"
  setpath "product" "applicationName" "espressivo-studio-insiders"
  setpath "product" "dataFolderName" ".espressivo-studio-insiders"
  setpath "product" "linuxIconName" "espressivo-studio-insiders"
  setpath "product" "quality" "insider"
  setpath "product" "urlProtocol" "espressivo-studio-insiders"
  setpath "product" "serverApplicationName" "espressivo-studio-server-insiders"
  setpath "product" "serverDataFolderName" ".espressivo-studio-server-insiders"
  setpath "product" "darwinBundleIdentifier" "app.espressivo.studio.insiders"
  setpath "product" "win32AppUserModelId" "EspressivoStudio.EspressivoStudioInsiders"
  setpath "product" "win32DirName" "Espressivo Studio Insiders"
  setpath "product" "win32MutexName" "espressivostudioinsiders"
  setpath "product" "win32NameVersion" "Espressivo Studio Insiders"
  setpath "product" "win32RegValueName" "EspressivoStudioInsiders"
  setpath "product" "win32ShellNameShort" "Espressivo Studio Insiders"
  setpath "product" "win32AppId" "{{87D98B40-AA56-4AAB-92B7-934998EB2311}"
  setpath "product" "win32x64AppId" "{{D5AF55A3-8002-4A8D-9AC6-861DEAB0FD75}"
  setpath "product" "win32arm64AppId" "{{F0B74F82-00E7-4F12-8220-12ACB9A5715C}"
  setpath "product" "win32UserAppId" "{{1F4C5616-069C-40E8-8A96-BF9D7A7AD92A}"
  setpath "product" "win32x64UserAppId" "{{00B957A1-DE82-48CD-86CB-9FE79D47B113}"
  setpath "product" "win32arm64UserAppId" "{{C6A5407F-4A72-4FB8-B86A-42B127C435EC}"
  setpath "product" "tunnelApplicationName" "espressivo-studio-tunnel-insiders"
  setpath "product" "win32TunnelServiceMutex" "espressivostudioinsiders-tunnelservice"
  setpath "product" "win32TunnelMutex" "espressivostudioinsiders-tunnel"
  setpath "product" "win32ContextMenu.x64.clsid" "15802CEC-F260-401A-98ED-DDC5E077BF71"
  setpath "product" "win32ContextMenu.arm64.clsid" "C1B4C2A3-F214-434A-9B86-00C6BC07869E"
else
  setpath "product" "nameShort" "Espressivo Studio"
  setpath "product" "nameLong" "Espressivo Studio"
  setpath "product" "applicationName" "espressivo-studio"
  setpath "product" "dataFolderName" ".espressivo-studio"
  setpath "product" "linuxIconName" "espressivo-studio"
  setpath "product" "quality" "stable"
  setpath "product" "urlProtocol" "espressivo-studio"
  setpath "product" "serverApplicationName" "espressivo-studio-server"
  setpath "product" "serverDataFolderName" ".espressivo-studio-server"
  setpath "product" "darwinBundleIdentifier" "app.espressivo.studio"
  setpath "product" "win32AppUserModelId" "EspressivoStudio.EspressivoStudio"
  setpath "product" "win32DirName" "Espressivo Studio"
  setpath "product" "win32MutexName" "espressivostudio"
  setpath "product" "win32NameVersion" "Espressivo Studio"
  setpath "product" "win32RegValueName" "EspressivoStudio"
  setpath "product" "win32ShellNameShort" "Espressivo Studio"
  setpath "product" "win32AppId" "{{4B98C393-E3C1-43FF-B322-A3EB9E2D11F0}"
  setpath "product" "win32x64AppId" "{{B7F026E7-FBCF-457F-B773-5DFA1A763F52}"
  setpath "product" "win32arm64AppId" "{{AA9CB159-2F8C-4D83-A6EE-B62B2849FA56}"
  setpath "product" "win32UserAppId" "{{124836B0-2ED4-4DAF-8853-0B67EEE4A0FF}"
  setpath "product" "win32x64UserAppId" "{{A919ECCD-93A5-4E20-B1D1-DEE59D2EC4DB}"
  setpath "product" "win32arm64UserAppId" "{{6746DC40-27F6-47CA-9711-3126BD5B7CD2}"
  setpath "product" "tunnelApplicationName" "espressivo-studio-tunnel"
  setpath "product" "win32TunnelServiceMutex" "espressivostudio-tunnelservice"
  setpath "product" "win32TunnelMutex" "espressivostudio-tunnel"
  setpath "product" "win32ContextMenu.x64.clsid" "975A6DE5-8067-4A81-BC44-7C13C014F956"
  setpath "product" "win32ContextMenu.arm64.clsid" "8B3E6594-C531-44FC-8541-CF6B8D890222"
fi

setpath_json "product" "tunnelApplicationConfig" '{}'

jsonTmp=$( jq -s '.[0] * .[1]' product.json ../product.json )
echo "${jsonTmp}" > product.json && unset jsonTmp

cat product.json
# }}}

# include common functions
. ../utils.sh

# {{{ apply patches

echo "APP_NAME=\"${APP_NAME}\""
echo "APP_NAME_LC=\"${APP_NAME_LC}\""
echo "ASSETS_REPOSITORY=\"${ASSETS_REPOSITORY}\""
echo "BINARY_NAME=\"${BINARY_NAME}\""
echo "GH_REPO_PATH=\"${GH_REPO_PATH}\""
echo "GLOBAL_DIRNAME=\"${GLOBAL_DIRNAME}\""
echo "ORG_NAME=\"${ORG_NAME}\""
echo "TUNNEL_APP_NAME=\"${TUNNEL_APP_NAME}\""

if [[ "${DISABLE_UPDATE}" == "yes" ]]; then
  mv ../patches/00-update-disable.patch.yet ../patches/00-update-disable.patch
fi

for file in ../patches/*.json; do
  if [[ -f "${file}" ]]; then
    apply_actions "${file}"
  fi
done

for file in ../patches/*.patch; do
  if [[ -f "${file}" ]]; then
    apply_patch "${file}"
  fi
done

if [[ "${VSCODE_QUALITY}" == "insider" ]]; then
  for file in ../patches/insider/*.patch; do
    if [[ -f "${file}" ]]; then
      apply_patch "${file}"
    fi
  done
fi

if [[ -d "../patches/${OS_NAME}/" ]]; then
  for file in "../patches/${OS_NAME}/"*.patch; do
    if [[ -f "${file}" ]]; then
      apply_patch "${file}"
    fi
  done
fi

for file in ../patches/user/*.patch; do
  if [[ -f "${file}" ]]; then
    apply_patch "${file}"
  fi
done

espressivoWorkbenchMain="src/vs/workbench/workbench.common.main.ts"
espressivoContributionImport="import './contrib/espressivo/browser/espressivo.contribution.js';"
if [[ -f "${espressivoWorkbenchMain}" ]] && grep -Fq "${espressivoContributionImport}" "${espressivoWorkbenchMain}"; then
  espressivoWorkbenchMainTmp="$(mktemp)"
  awk -v import="${espressivoContributionImport}" '$0 != import { print }' "${espressivoWorkbenchMain}" > "${espressivoWorkbenchMainTmp}"
  mv "${espressivoWorkbenchMainTmp}" "${espressivoWorkbenchMain}"
fi

espressivoWorkbenchDesktopMain="src/vs/workbench/workbench.desktop.main.ts"
espressivoContributionDesktopAnchor="import './electron-browser/desktop.contribution.js';"
if [[ -f "${espressivoWorkbenchDesktopMain}" ]] && ! grep -Fq "${espressivoContributionImport}" "${espressivoWorkbenchDesktopMain}"; then
  if grep -Fq "${espressivoContributionDesktopAnchor}" "${espressivoWorkbenchDesktopMain}"; then
    espressivoWorkbenchDesktopMainTmp="$(mktemp)"
    awk -v anchor="${espressivoContributionDesktopAnchor}" -v import="${espressivoContributionImport}" '
      { print }
      $0 == anchor { print ""; print "// Espressivo core"; print import }
    ' "${espressivoWorkbenchDesktopMain}" > "${espressivoWorkbenchDesktopMainTmp}"
    mv "${espressivoWorkbenchDesktopMainTmp}" "${espressivoWorkbenchDesktopMain}"
  else
    printf '\n%s\n' "${espressivoContributionImport}" >> "${espressivoWorkbenchDesktopMain}"
  fi
fi

espressivoRuntimeClientImport="import '../platform/espressivo/electron-browser/espressivoRuntimeService.js';"
espressivoProjectClientImport="import '../platform/espressivo/electron-browser/espressivoProjectService.js';"
espressivoRuntimeClientAnchor="import './services/process/electron-browser/processService.js';"
if [[ -f "${espressivoWorkbenchDesktopMain}" ]] && ! grep -Fq "${espressivoRuntimeClientImport}" "${espressivoWorkbenchDesktopMain}"; then
  if grep -Fq "${espressivoRuntimeClientAnchor}" "${espressivoWorkbenchDesktopMain}"; then
    espressivoWorkbenchDesktopMainTmp="$(mktemp)"
    awk -v anchor="${espressivoRuntimeClientAnchor}" -v import="${espressivoRuntimeClientImport}" '
      { print }
      $0 == anchor { print import }
    ' "${espressivoWorkbenchDesktopMain}" > "${espressivoWorkbenchDesktopMainTmp}"
    mv "${espressivoWorkbenchDesktopMainTmp}" "${espressivoWorkbenchDesktopMain}"
  else
    printf '\n%s\n' "${espressivoRuntimeClientImport}" >> "${espressivoWorkbenchDesktopMain}"
  fi
fi
if [[ -f "${espressivoWorkbenchDesktopMain}" ]] && ! grep -Fq "${espressivoProjectClientImport}" "${espressivoWorkbenchDesktopMain}"; then
  if grep -Fq "${espressivoRuntimeClientImport}" "${espressivoWorkbenchDesktopMain}"; then
    espressivoWorkbenchDesktopMainTmp="$(mktemp)"
    awk -v anchor="${espressivoRuntimeClientImport}" -v import="${espressivoProjectClientImport}" '
      { print }
      $0 == anchor { print import }
    ' "${espressivoWorkbenchDesktopMain}" > "${espressivoWorkbenchDesktopMainTmp}"
    mv "${espressivoWorkbenchDesktopMainTmp}" "${espressivoWorkbenchDesktopMain}"
  else
    printf '\n%s\n' "${espressivoProjectClientImport}" >> "${espressivoWorkbenchDesktopMain}"
  fi
fi

espressivoElectronApp="src/vs/code/electron-main/app.ts"
espressivoRuntimeMainImport="import { EspressivoRuntimeMainService } from '../../platform/espressivo/electron-main/espressivoRuntimeMainService.js';"
espressivoProjectMainImport="import { EspressivoProjectMainService } from '../../platform/espressivo/electron-main/espressivoProjectMainService.js';"
espressivoRuntimeMainImportAnchor="import { ProcessMainService } from '../../platform/process/electron-main/processMainService.js';"
espressivoRuntimeChannelImport="import { ESPRESSIVO_RUNTIME_MAIN_CHANNEL, ESPRESSIVO_PROJECT_MAIN_CHANNEL } from '../../platform/espressivo/common/espressivo.js';"
espressivoRuntimeChannelImportAnchor="import { IProductService } from '../../platform/product/common/productService.js';"
if [[ -f "${espressivoElectronApp}" ]] && ! grep -Fq "${espressivoRuntimeMainImport}" "${espressivoElectronApp}"; then
  espressivoElectronAppTmp="$(mktemp)"
  awk -v anchor="${espressivoRuntimeMainImportAnchor}" -v import="${espressivoRuntimeMainImport}" '
    { print }
    $0 == anchor { print import }
  ' "${espressivoElectronApp}" > "${espressivoElectronAppTmp}"
  mv "${espressivoElectronAppTmp}" "${espressivoElectronApp}"
fi
if [[ -f "${espressivoElectronApp}" ]] && ! grep -Fq "${espressivoProjectMainImport}" "${espressivoElectronApp}"; then
  espressivoElectronAppTmp="$(mktemp)"
  awk -v anchor="${espressivoRuntimeMainImport}" -v import="${espressivoProjectMainImport}" '
    { print }
    $0 == anchor { print import }
  ' "${espressivoElectronApp}" > "${espressivoElectronAppTmp}"
  mv "${espressivoElectronAppTmp}" "${espressivoElectronApp}"
fi
if [[ -f "${espressivoElectronApp}" ]] && ! grep -Fq "${espressivoRuntimeChannelImport}" "${espressivoElectronApp}"; then
  espressivoElectronAppTmp="$(mktemp)"
  awk -v anchor="${espressivoRuntimeChannelImportAnchor}" -v import="${espressivoRuntimeChannelImport}" '
    { print }
    $0 == anchor { print import }
  ' "${espressivoElectronApp}" > "${espressivoElectronAppTmp}"
  mv "${espressivoElectronAppTmp}" "${espressivoElectronApp}"
fi
if [[ -f "${espressivoElectronApp}" ]] && ! grep -Fq "const espressivoRuntimeChannel = ProxyChannel.fromService" "${espressivoElectronApp}"; then
  espressivoElectronAppTmp="$(mktemp)"
  awk '
    { print }
    $0 ~ /mainProcessElectronServer\.registerChannel\('\''process'\'', processChannel\);/ {
      print "";
      print "\t\t// Espressivo Runtime";
      print "\t\tconst espressivoRuntimeChannel = ProxyChannel.fromService(new EspressivoRuntimeMainService(accessor.get(IEnvironmentMainService), accessor.get(ILifecycleMainService), this.logService), disposables);";
      print "\t\tmainProcessElectronServer.registerChannel(ESPRESSIVO_RUNTIME_MAIN_CHANNEL, espressivoRuntimeChannel);";
      print "\t\tconst espressivoProjectChannel = ProxyChannel.fromService(new EspressivoProjectMainService(accessor.get(IEnvironmentMainService), this.logService), disposables);";
      print "\t\tmainProcessElectronServer.registerChannel(ESPRESSIVO_PROJECT_MAIN_CHANNEL, espressivoProjectChannel);";
    }
  ' "${espressivoElectronApp}" > "${espressivoElectronAppTmp}"
  mv "${espressivoElectronAppTmp}" "${espressivoElectronApp}"
fi
# }}}

set -x

# {{{ install dependencies
export ELECTRON_SKIP_BINARY_DOWNLOAD=1
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

if [[ "${OS_NAME}" == "linux" ]]; then
  export VSCODE_SKIP_NODE_VERSION_CHECK=1

   if [[ "${npm_config_arch}" == "arm" ]]; then
    export npm_config_arm_version=7
  fi
elif [[ "${OS_NAME}" == "windows" ]]; then
  if [[ "${npm_config_arch}" == "arm" ]]; then
    export npm_config_arm_version=7
  fi
else
  if [[ "${CI_BUILD}" != "no" ]]; then
    clang++ --version
  fi
fi

node build/npm/preinstall.ts

mv .npmrc .npmrc.bak
cp ../npmrc .npmrc

for i in {1..5}; do # try 5 times
  if [[ "${CI_BUILD}" != "no" && "${OS_NAME}" == "osx" ]]; then
    CXX=clang++ npm ci && break
  else
    npm ci && break
  fi

  if [[ $i == 5 ]]; then
    echo "Npm install failed too many times" >&2
    exit 1
  fi
  echo "Npm install failed $i, trying again..."

  sleep $(( 15 * (i + 1)))
done

mv .npmrc.bak .npmrc
# }}}

# package.json
cp package.json{,.bak}

setpath "package" "version" "${RELEASE_VERSION%-insider}"

replace 's|Microsoft Corporation|Espressivo|' package.json

cp resources/server/manifest.json{,.bak}

if [[ "${VSCODE_QUALITY}" == "insider" ]]; then
  setpath "resources/server/manifest" "name" "Espressivo Studio - Insiders"
  setpath "resources/server/manifest" "short_name" "Espressivo Studio - Insiders"
else
  setpath "resources/server/manifest" "name" "Espressivo Studio"
  setpath "resources/server/manifest" "short_name" "Espressivo Studio"
fi

# announcements
replace "s|\\[\\/\\* BUILTIN_ANNOUNCEMENTS \\*\\/\\]|$( tr -d '\n' < ../announcements-builtin.json )|" src/vs/workbench/contrib/welcomeGettingStarted/browser/gettingStarted.ts

../undo_telemetry.sh

replace 's|Microsoft Corporation|Espressivo|' build/lib/electron.ts
replace 's|([0-9]) Microsoft|\1 Espressivo|' build/lib/electron.ts

if [[ "${OS_NAME}" == "linux" ]]; then
  # microsoft adds their apt repo to sources
  # unless the app name is code-oss
  # as we are renaming the application to Espressivo Studio
  # we need to edit a line in the post install template
  if [[ "${VSCODE_QUALITY}" == "insider" ]]; then
    sed -i "s/code-oss/espressivo-studio-insiders/" resources/linux/debian/postinst.template
  else
    sed -i "s/code-oss/espressivo-studio/" resources/linux/debian/postinst.template
  fi

  # fix the packages metadata
  # code.appdata.xml
  sed -i 's|Visual Studio Code|Espressivo Studio|g' resources/linux/code.appdata.xml
  sed -i 's|VSCodium|Espressivo Studio|g' resources/linux/code.appdata.xml
  sed -i "s|https://code.visualstudio.com/docs/setup/linux|https://github.com/${GH_REPO_PATH}#download-install|" resources/linux/code.appdata.xml
  sed -i "s|https://code.visualstudio.com/home/home-screenshot-linux-lg.png|https://github.com/${GH_REPO_PATH}|" resources/linux/code.appdata.xml
  sed -i "s|https://code.visualstudio.com|https://github.com/${GH_REPO_PATH}|" resources/linux/code.appdata.xml
  sed -i "s|https://www.vscodium.com|https://github.com/${GH_REPO_PATH}|g" resources/linux/code.appdata.xml
  sed -i 's|Code editing. Redefined.|AI native symbolic music arrangement workspace.|' resources/linux/code.appdata.xml

  # control.template
  sed -i "s|Microsoft Corporation <vscode-linux@microsoft.com>|Espressivo https://github.com/${GH_REPO_PATH}/graphs/contributors|"  resources/linux/debian/control.template
  sed -i 's|Visual Studio Code|Espressivo Studio|g' resources/linux/debian/control.template
  sed -i "s|https://code.visualstudio.com/docs/setup/linux|https://github.com/${GH_REPO_PATH}#download-install|" resources/linux/debian/control.template
  sed -i "s|https://code.visualstudio.com|https://github.com/${GH_REPO_PATH}|" resources/linux/debian/control.template

  # code.spec.template
  sed -i 's|Microsoft Corporation|Espressivo|' resources/linux/rpm/code.spec.template
  sed -i "s|Visual Studio Code Team <vscode-linux@microsoft.com>|Espressivo https://github.com/${GH_REPO_PATH}/graphs/contributors|" resources/linux/rpm/code.spec.template
  sed -i 's|Visual Studio Code|Espressivo Studio|' resources/linux/rpm/code.spec.template
  sed -i "s|https://code.visualstudio.com/docs/setup/linux|https://github.com/${GH_REPO_PATH}#download-install|" resources/linux/rpm/code.spec.template
  sed -i "s|https://code.visualstudio.com|https://github.com/${GH_REPO_PATH}|" resources/linux/rpm/code.spec.template

  # snapcraft.yaml
  sed -i 's|Visual Studio Code|Espressivo Studio|' resources/linux/rpm/code.spec.template
elif [[ "${OS_NAME}" == "windows" ]]; then
  # code.iss
  sed -i "s|https://code.visualstudio.com|https://github.com/${GH_REPO_PATH}|" build/win32/code.iss
  sed -i 's|Microsoft Corporation|Espressivo|' build/win32/code.iss
fi

cd ..
