export CARGO_NET_GIT_FETCH_WITH_CLI="true"
export VSCODE_CLI_APP_NAME="espressivostudio"
export VSCODE_CLI_BINARY_NAME="espressivo-studio-server-insiders"
export VSCODE_CLI_DOWNLOAD_URL="https://github.com/bloggerwang1217/EspressiveStudio/releases"
export VSCODE_CLI_QUALITY="insider"
export VSCODE_CLI_UPDATE_URL="https://raw.githubusercontent.com/bloggerwang1217/versions/refs/heads/master"

cargo build --release --target aarch64-apple-darwin --bin=code

cp target/aarch64-apple-darwin/release/code "../../VSCode-darwin-arm64/Espressivo Studio - Insiders.app/Contents/Resources/app/bin/espressivo-studio-tunnel-insiders"

"../../VSCode-darwin-arm64/Espressivo Studio - Insiders.app/Contents/Resources/app/bin/espressivo-studio-insiders" serve-web
