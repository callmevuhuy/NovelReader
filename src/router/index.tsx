import React, { useEffect } from "react";
import { Route, Switch, HashRouter, Redirect } from "react-router-dom";
import Manager from "../pages/manager";
import Stats from "../pages/stats";
import HtmlReader from "../pages/reader";
import _Redirect from "../pages/redirect";
import i18n from "../i18n";
import { ConfigService } from "../assets/lib/kookit-extra-browser.min";

const Router = () => {
  useEffect(() => {
    i18n.changeLanguage("en");
    ConfigService.setReaderConfig("lang", "en");
  }, []);
  return (
    <HashRouter>
      <Switch>
        <Route component={Manager} path="/manager" />
        <Route path="/login" render={() => <Redirect to="/manager" />} />
        <Route component={Stats} path="/stats" />
        <Route component={HtmlReader} path="/epub" />
        <Route component={HtmlReader} path="/mobi" />
        <Route component={HtmlReader} path="/cbr" />
        <Route component={HtmlReader} path="/cbt" />
        <Route component={HtmlReader} path="/cbz" />
        <Route component={HtmlReader} path="/cb7" />
        <Route component={HtmlReader} path="/azw3" />
        <Route component={HtmlReader} path="/azw" />
        <Route component={HtmlReader} path="/txt" />
        <Route component={HtmlReader} path="/docx" />
        <Route component={HtmlReader} path="/md" />
        <Route component={HtmlReader} path="/fb2" />
        <Route component={HtmlReader} path="/html" />
        <Route component={HtmlReader} path="/htm" />
        <Route component={HtmlReader} path="/xml" />
        <Route component={HtmlReader} path="/xhtml" />
        <Route component={HtmlReader} path="/mhtml" />
        <Route component={HtmlReader} path="/href" />
        <Route component={HtmlReader} path="/pdf" />
        <Route component={_Redirect} path="/" />
      </Switch>
    </HashRouter>
  );
};

export default Router;
