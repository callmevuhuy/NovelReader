import React from "react";
import "./settingDialog.css";
import { SettingInfoProps, SettingInfoState } from "./interface";
import { Trans } from "react-i18next";
import GeneralSetting from "../../../containers/settings/generalSetting";
import ReadingSetting from "../../../containers/settings/readingSetting";
import AppearanceSetting from "../../../containers/settings/appearanceSetting";
import AboutSetting from "../../../containers/settings/aboutSetting";
import DataSetting from "../../../containers/settings/dataSetting";
import BackgroundSetting from "../../../containers/settings/backgroundSetting";
import FontSetting from "../../../containers/settings/fontSetting";
import ChapterSetting from "../../../containers/settings/chapterSetting";
import TextSetting from "../../../containers/settings/textSetting";
import DictSetting from "../../../containers/settings/dictSetting";
import MoreSetting from "../../../containers/settings/moreSetting";
import ShortcutSetting from "../../../containers/settings/shortcutSetting";
import { isElectron } from "react-device-detect";

class SettingDialog extends React.Component<
  SettingInfoProps,
  SettingInfoState
> {
  contentRef = React.createRef<HTMLDivElement>();

  constructor(props: SettingInfoProps) {
    super(props);
    const mode = props.settingMode;
    this.state = {
      generalSubtab: mode === "more" ? "security" : "general",
      appearanceSubtab: mode === "background" ? "background" : "theme",
      rulesSubtab:
        mode === "text" ? "text" : mode === "dict" ? "dict" : "chapter",
    };
  }

  componentDidMount(): void {
    this.props.handleFetchPlugins();
    this.props.handleFetchDataSourceList();
  }

  componentDidUpdate(prevProps: SettingInfoProps): void {
    if (prevProps.settingMode !== this.props.settingMode) {
      this.contentRef.current?.scrollTo(0, 0);
      const mode = this.props.settingMode;
      if (mode === "background") {
        this.setState({ appearanceSubtab: "background" });
      } else if (mode === "appearance") {
        this.setState({ appearanceSubtab: "theme" });
      } else if (mode === "chapter") {
        this.setState({ rulesSubtab: "chapter" });
      } else if (mode === "text") {
        this.setState({ rulesSubtab: "text" });
      } else if (mode === "dict") {
        this.setState({ rulesSubtab: "dict" });
      } else if (mode === "more") {
        this.setState({ generalSubtab: "security" });
      } else if (mode === "general") {
        this.setState({ generalSubtab: "general" });
      }
    }
  }

  getActiveCategory = () => {
    const mode = this.props.settingMode;
    if (mode === "background") return "appearance";
    if (
      mode === "chapter" ||
      mode === "text" ||
      mode === "dict" ||
      mode === "rules"
    )
      return "rules";
    if (mode === "more") return "general";
    return mode;
  };

  renderSidebarItem = (
    mode: string,
    iconClass: string,
    labelKey: string,
    fontSize: string
  ) => {
    const isActive = this.getActiveCategory() === mode;
    return (
      <div
        className={"setting-dialog-sidebar-item" + (isActive ? " active" : "")}
        onClick={() => {
          this.props.handleSettingMode(mode);
        }}
      >
        <span
          className={"setting-dialog-sidebar-icon " + iconClass}
          style={fontSize ? { fontSize } : {}}
        ></span>
        <Trans>{labelKey}</Trans>
      </div>
    );
  };

  getCurrentPageTitle = () => {
    const category = this.getActiveCategory();
    switch (category) {
      case "general":
        return this.state.generalSubtab === "security"
          ? "Security & Proxy"
          : "General";
      case "reading":
        return "Reading";
      case "shortcut":
        return "Shortcuts";
      case "appearance":
        return this.state.appearanceSubtab === "background"
          ? "Background"
          : "Appearance";
      case "font":
        return "Font management";
      case "rules":
        return "Text & Rules";
      case "data":
        return "Data";
      case "about":
        return "About";
      default:
        return "Setting";
    }
  };

  renderSubtabs = () => {
    const category = this.getActiveCategory();
    if (category === "general") {
      return (
        <div className="setting-dialog-subtabs">
          <div
            className={
              "setting-dialog-subtab-btn" +
              (this.state.generalSubtab === "general" ? " active" : "")
            }
            onClick={() => {
              this.setState({ generalSubtab: "general" });
              this.contentRef.current?.scrollTo(0, 0);
            }}
          >
            <Trans>General</Trans>
          </div>
          <div
            className={
              "setting-dialog-subtab-btn" +
              (this.state.generalSubtab === "security" ? " active" : "")
            }
            onClick={() => {
              this.setState({ generalSubtab: "security" });
              this.contentRef.current?.scrollTo(0, 0);
            }}
          >
            <Trans>Security & Proxy</Trans>
          </div>
        </div>
      );
    }
    if (category === "appearance") {
      return (
        <div className="setting-dialog-subtabs">
          <div
            className={
              "setting-dialog-subtab-btn" +
              (this.state.appearanceSubtab === "theme" ? " active" : "")
            }
            onClick={() => {
              this.setState({ appearanceSubtab: "theme" });
              this.contentRef.current?.scrollTo(0, 0);
            }}
          >
            <Trans>Theme & Style</Trans>
          </div>
          <div
            className={
              "setting-dialog-subtab-btn" +
              (this.state.appearanceSubtab === "background" ? " active" : "")
            }
            onClick={() => {
              this.setState({ appearanceSubtab: "background" });
              this.contentRef.current?.scrollTo(0, 0);
            }}
          >
            <Trans>Background</Trans>
          </div>
        </div>
      );
    }
    if (category === "rules") {
      return (
        <div className="setting-dialog-subtabs">
          <div
            className={
              "setting-dialog-subtab-btn" +
              (this.state.rulesSubtab === "chapter" ? " active" : "")
            }
            onClick={() => {
              this.setState({ rulesSubtab: "chapter" });
              this.contentRef.current?.scrollTo(0, 0);
            }}
          >
            <Trans>TXT Parser</Trans>
          </div>
          <div
            className={
              "setting-dialog-subtab-btn" +
              (this.state.rulesSubtab === "text" ? " active" : "")
            }
            onClick={() => {
              this.setState({ rulesSubtab: "text" });
              this.contentRef.current?.scrollTo(0, 0);
            }}
          >
            <Trans>Text Rules</Trans>
          </div>
          {isElectron && (
            <div
              className={
                "setting-dialog-subtab-btn" +
                (this.state.rulesSubtab === "dict" ? " active" : "")
              }
              onClick={() => {
                this.setState({ rulesSubtab: "dict" });
                this.contentRef.current?.scrollTo(0, 0);
              }}
            >
              <Trans>Local Dictionary</Trans>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  renderContent = () => {
    const category = this.getActiveCategory();
    switch (category) {
      case "general":
        return this.state.generalSubtab === "security" ? (
          <MoreSetting />
        ) : (
          <GeneralSetting />
        );
      case "reading":
        return <ReadingSetting />;
      case "appearance":
        return this.state.appearanceSubtab === "background" ? (
          <BackgroundSetting />
        ) : (
          <AppearanceSetting />
        );
      case "shortcut":
        return <ShortcutSetting />;
      case "font":
        return <FontSetting />;
      case "rules":
        return this.state.rulesSubtab === "text" ? (
          <TextSetting />
        ) : this.state.rulesSubtab === "dict" ? (
          <DictSetting />
        ) : (
          <ChapterSetting />
        );
      case "data":
        return <DataSetting />;
      case "about":
        return <AboutSetting />;
      default:
        return <GeneralSetting />;
    }
  };

  render() {
    return (
      <div className="setting-dialog-container">
        {/* 左侧导航栏 */}
        <div className="setting-dialog-sidebar">
          <div className="setting-dialog-sidebar-title">
            <Trans>Setting</Trans>
          </div>

          <div className="setting-dialog-sidebar-group">
            {this.renderSidebarItem("general", "icon-setting", "General", "")}
            {this.renderSidebarItem(
              "reading",
              "icon-bookshelf-line",
              "Reading",
              ""
            )}
            {this.renderSidebarItem(
              "appearance",
              "icon-highlight-line",
              "Appearance",
              "20px"
            )}
            {this.renderSidebarItem(
              "shortcut",
              "icon-keyboard",
              "Shortcuts",
              ""
            )}
            {this.renderSidebarItem(
              "font",
              "icon-font",
              "Font management",
              "18px"
            )}
            {this.renderSidebarItem(
              "rules",
              "icon-convert-text",
              "Text & Rules",
              "19px"
            )}
            {this.renderSidebarItem("data", "icon-archive", "Data", "15px")}
          </div>

          <hr className="setting-dialog-sidebar-divider" />

          <div className="setting-dialog-sidebar-group">
            {this.renderSidebarItem("about", "icon-detail", "About", "18px")}
          </div>
        </div>

        {/* 右侧主内容区 */}
        <div className="setting-dialog-main">
          <div className="setting-dialog-main-header">
            <Trans>{this.getCurrentPageTitle()}</Trans>
          </div>

          {this.renderSubtabs()}

          <div
            className="setting-close-container"
            onClick={() => {
              this.props.handleSetting(false);
              this.props.handleSettingMode("general");
            }}
          >
            <span className="icon-close setting-close"></span>
          </div>

          <div className="setting-dialog-info" ref={this.contentRef}>
            {this.renderContent()}
          </div>
        </div>
      </div>
    );
  }
}

export default SettingDialog;
