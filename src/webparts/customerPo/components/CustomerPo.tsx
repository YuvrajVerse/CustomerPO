import * as React from "react";
import styles from "./CustomerPo.module.scss";
import type { ICustomerPoProps } from "./ICustomerPoProps";
import { HashRouter, Switch, Route } from "react-router-dom";

//-----Pages-----//
import InitiatorLanding from "./Pages/CustomerPOLanding";
import UserDashboard from "./Pages/UserDashboard";
import NewPoRequest from "./Pages/NewPoRequest";
import EditPoRequest from "./Pages/EditPoRequest";
export default class CustomerPo extends React.Component<ICustomerPoProps> {
  public render(): React.ReactElement<ICustomerPoProps> {
    const { hasTeamsContext } = this.props;

    return (
      <section
        className={`${styles.customerPo} ${hasTeamsContext ? styles.teams : ""}`}
      >
        <HashRouter>
          <Switch>

            <Route exact path="/" render={() => <InitiatorLanding {...this.props} />}/>
            <Route exact path="/UserDashboard" render={() => <UserDashboard {...this.props} />}/>
            <Route exact path="/NewPoRequest" render={() => <NewPoRequest {...this.props} />}/>
            <Route
              exact
              path="/EditPoRequest/:id"
              render={() => <EditPoRequest {...this.props} />}
/>          </Switch>
        </HashRouter>
      </section>
    );
  }
}
