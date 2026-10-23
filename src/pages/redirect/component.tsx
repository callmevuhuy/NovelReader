import React from "react";
import "./manager.css";
import { RedirectProps, RedirectState } from "./interface";
import { Trans } from "react-i18next";
import { getParamsFromUrl } from "../../utils/file/common";
import copy from "copy-text-to-clipboard";
import { withRouter } from "react-router-dom";
import Lottie from "lottie-react";
import emptyDark from "../../assets/images/empty-dark.svg";
import emptyLight from "../../assets/images/empty-light.svg";
import animationSuccess from "../../assets/lotties/success.json";
import toast, { Toaster } from "react-hot-toast";
import { ConfigService } from "../../assets/lib/kookit-extra-browser.min";
import * as Kookit from "../../assets/lib/kookit.min";
import { removeSearchParams } from "../../utils/common";
import { BookHelper } from "../../assets/lib/kookit.min";
declare var window: any;

class Redirect extends React.Component<RedirectProps, RedirectState> {
  timer!: NodeJS.Timeout;
  constructor(props: RedirectProps) {
    super(props);
    this.state = {
      isAuthed: false,
      isError: false,
      token: "",
    };
  }
  handleFinish = () => {
    this.props.handleLoadingDialog(false);
  };
  showMessage = (message: string) => {
    toast(this.props.t(message));
  };
  componentDidMount() {
    const url = new URL(document.location.href);
    const params = new URLSearchParams(url.search);
    const hashParams = new URLSearchParams(url.hash.split("?")[1] || "");
    const code = params.get("code") || hashParams.get("code");
    const accessToken = params.get("access_token") || hashParams.get("access_token");
    if (url.hash === "#/" && !code) {
      this.props.history.push("/manager/home");
    }
    if (params.has("error") || hashParams.has("error")) {
      this.setState({ isError: true });
    }
    if (url.pathname.includes("import") || url.hash.split("?")[0].includes("import")) {
      window.Kookit = Kookit;
      window.BookHelper = BookHelper;
    }
    if (code) {
      const callbackParams: any = getParamsFromUrl();
      callbackParams.code = code;
      removeSearchParams();
      const locationId = params.get("locationid") || hashParams.get("locationid");
      if (locationId) {
        callbackParams.code = callbackParams.code + "$" + locationId;
      }
      this.setState({ token: callbackParams.code });
      this.setState({ isAuthed: true });
      let state = params.get("state") || hashParams.get("state");
      // boxnet doesn't allow | in state
      if (state) {
        if (state.indexOf("boxnet") > -1 || state.indexOf("adrive") > -1) {
          const encodedState = state.split("$")[1];
          const customParams = JSON.parse(decodeURIComponent(encodedState));
          if (customParams && customParams.deeplink) {
            window.location.replace(
              customParams.deeplink +
                "?code=" +
                callbackParams.code +
                "&state=" +
                state.replace("$", "|")
            );
          }
        } else {
          const encodedState = state.split("|")[1];
          const customParams = JSON.parse(decodeURIComponent(encodedState));
          if (customParams && customParams.deeplink) {
            window.location.replace(
              customParams.deeplink + "?code=" + callbackParams.code + "&state=" + state
            );
          }
        }
      }
    }
    if (accessToken) {
      let params: any = getParamsFromUrl();
      this.setState({ token: accessToken });
      this.setState({ isAuthed: true });
    }
  }

  render() {
    if (this.state.isError || this.state.isAuthed) {
      return (
        <div className="backup-page-finish-container">
          <Toaster
            toastOptions={{
              style: {
                wordWrap: "break-word",
                wordBreak: "break-word",
                whiteSpace: "normal",
                overflowWrap: "break-word",
              },
            }}
          />
          <div className="backup-page-finish" style={{ maxWidth: "70%" }}>
            {this.state.isAuthed ? (
              <Lottie
                animationData={animationSuccess}
                loop={false}
                style={{ height: 80, width: "100%" }}
              />
            ) : (
              <span className="icon-close auth-page-close-icon theme-color-delete"></span>
            )}

            <div className="backup-page-finish-text">
              <Trans>
                {this.state.isAuthed
                  ? "Authorisation successful"
                  : "Authorisation failed"}
              </Trans>
            </div>
            {this.state.isAuthed ? (
              <div
                className="token-dialog-token-text"
                onClick={() => {
                  copy(this.state.token);
                  toast.success(this.props.t("Copied"));
                }}
              >
                <Trans>Copy token</Trans>
              </div>
            ) : null}
          </div>
        </div>
      );
    }

    return (
      <div className="manager">
        <div className="empty-page-info-container" style={{ margin: 100 }}>
          <div className="empty-page-info-main">
            <Trans>It seems like you're lost</Trans>
          </div>
          <div
            className="empty-page-info-sub"
            onClick={() => {
              this.props.history.push("/manager/home");
            }}
            style={{ marginTop: 10, cursor: "pointer" }}
          >
            <Trans>Return to home</Trans>
          </div>
        </div>
        <img
          src={
            ConfigService.getReaderConfig("appSkin") === "night" ||
            (ConfigService.getReaderConfig("appSkin") === "system" &&
              ConfigService.getReaderConfig("isOSNight") === "yes")
              ? emptyDark
              : emptyLight
          }
          alt=""
          className="empty-page-illustration"
        />
        <Toaster
          position="top-right"
          containerStyle={{
            maxWidth: "500px",
          }}
          toastOptions={{
            style: {
              wordWrap: "break-word",
              wordBreak: "break-word",
              whiteSpace: "normal",
              overflowWrap: "break-word",
            },
          }}
        />
      </div>
    );
  }
}

export default withRouter(Redirect as any);
