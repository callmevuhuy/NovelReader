import React from "react";
import { SettingInfoProps, SettingInfoState } from "./interface";
import { Trans } from "react-i18next";
import packageJson from "../../../../package.json";
import { openExternalUrl } from "../../../utils/common";
import { isElectron } from "react-device-detect";

declare var window: any;

class AboutSetting extends React.Component<SettingInfoProps, SettingInfoState> {
  constructor(props: SettingInfoProps) {
    super(props);
    this.state = {};
  }

  render() {
    return (
      <>
        <div className="setting-dialog-new-title">
          <Trans>Application</Trans>
          <span>Novel Reader</span>
        </div>
        <div className="setting-dialog-new-title">
          <Trans>Current version</Trans>
          <span>{packageJson.version}</span>
        </div>
        <div className="setting-dialog-new-title">
          <Trans>License</Trans>
          <span>GNU AGPL-3.0</span>
        </div>
        <div className="setting-dialog-new-title">
          <Trans>Base Platform</Trans>
          <span>Koodo Reader v2.4.6 (Open Source)</span>
        </div>

        {isElectron && (
          <div className="setting-dialog-new-title">
            <Trans>Get debug logs</Trans>
            <span
              className="change-location-button"
              onClick={async () => {
                const ipcRenderer = window.electronAPI;
                ipcRenderer.invoke("get-debug-logs", "ping");
              }}
            >
              <Trans>Locate</Trans>
            </span>
          </div>
        )}

        {isElectron && (
          <div className="setting-dialog-new-title">
            <Trans>Open console</Trans>
            <span
              className="change-location-button"
              onClick={async () => {
                window.electronAPI.invoke("open-console", "ping");
              }}
            >
              <Trans>View</Trans>
            </span>
          </div>
        )}

        <div className="setting-dialog-new-title">
          <Trans>Upstream repository</Trans>
          <span
            className="change-location-button"
            onClick={() => {
              openExternalUrl("https://github.com/koodo-reader/koodo-reader");
            }}
          >
            <Trans>Visit</Trans>
          </span>
        </div>
      </>
    );
  }
}

export default AboutSetting;
