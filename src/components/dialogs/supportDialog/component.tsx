import React from "react";
import "./supportDialog.css";
import { SupportDialogProps, SupportDialogState } from "./interface";

class SupportDialog extends React.Component<
  SupportDialogProps,
  SupportDialogState
> {
  constructor(props: SupportDialogProps) {
    super(props);
    this.state = {
      isRedeemCode: false,
      isExitPro: false,
      redeemCode: "",
    };
  }

  handleClose = () => {
    this.props.handleShowSupport(false);
  };

  render() {
    return null;
  }
}

export default SupportDialog;
