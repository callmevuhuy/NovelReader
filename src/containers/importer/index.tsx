import { connect } from "react-redux";
import { stateType } from "../../store";
import NovelImporter from "./component";
import { withTranslation } from "react-i18next";
import { withRouter } from "react-router-dom";

const mapStateToProps = (state: stateType) => {
  return {
    isCollapsed: state.sidebar.isCollapsed,
  };
};

export default connect(
  mapStateToProps,
  {}
)(withTranslation()(withRouter(NovelImporter as any) as any) as any);
