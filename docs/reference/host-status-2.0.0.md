# Host compatibility for 2.0.0

Vendor feeds were checked on 2026-12-19. These are separate from installed builds and previous observed compatibility. Newer vendor builds need their own native-session acceptance.

| Host or surface | Vendor feed | Observed compatibility |
| --- | --- | --- |
| Unified TRAE CN Desktop | [3.4.38](https://api.trae.cn/icube/api/v1/native/version/trae/cn/latest) | 3.4.33 installed; authentication unavailable |
| TRAE CN CLI | [0.225.0](https://lf-cdn.trae.com.cn/obj/trae-com-cn/trae-cli/v2/public/stable/latest.json) | 0.225.0 exact native CLI registered, listed and removed the locally installed 2.0 dashboard connector; hosted authentication unavailable |

Use the [host routes](host-routes.md) and [installation guide](../03-install-and-host-verification.md) for the selected native client. Keep native package pins and compatibility variants aligned with the installed host. Mainland releases are the primary targets where distinct channels exist. International editions with equivalent maintained capabilities are untested. Retired editions are outside active 2.0 support.

TRAE CN is compatibility-only. The unified desktop and current 0.225.0 CLI are the active targets. The local 2.0 CLI package installed, registered and removed its native dashboard connector; its Canvas and Agents views passed the extracted-package browser capture. Signed-in desktop and hosted agents remain unavailable. Check the matching [installation path](../03-install-and-host-verification.md) and [release notes](../../RELEASE_NOTES.md) before upgrading your active workspace.
