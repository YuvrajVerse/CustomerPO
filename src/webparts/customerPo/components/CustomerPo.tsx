import * as React from "react";
import styles from "./CustomerPo.module.scss";
import type { ICustomerPoProps } from "./ICustomerPoProps";
import { HashRouter, Switch, Route } from "react-router-dom";

//-----Pages-----//
import InitiatorLanding from "./Pages/CustomerPOLanding";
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
            {/* <Route exact path="/userDashboard" render={() => <UserDashboard {...this.props} />}/> */}
          </Switch>
        </HashRouter>
      </section>
    );
  }
}
