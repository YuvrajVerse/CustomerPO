import * as React from "react";
import { faBars, faUser, faUserCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useHistory } from "react-router-dom";

import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";

import type { ICustomerPoProps } from "../ICustomerPoProps";

import "../Pages/CSS/CustomerPOLanding.scss";

const InitiatorLanding: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();

  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  const toggleSidebar = (): void => {
    setIsSidebarOpen((prev) => !prev);
  };

  return (
    <section className="landing-wrapper">

      {/* ================= SIDEBAR ================= */}
      <div className={`landing-sidebar ${isSidebarOpen ? "open" : "close"}`}>
        <div className="menu-icon" onClick={toggleSidebar}>
          <FontAwesomeIcon icon={faBars} />
        </div>
      </div>

      {/* ================= MAIN ================= */}
      <div className="landing-main">

        {/* HEADER */}
        <div className="landing-header">

          {/* COMPANY LOGO (UPDATED) */}
          <div className="header-left">
            <div className="company-logo">
              <img src={sonaLogo} alt="Sona Logo" />
            </div>
          </div>

          {/* USER INFO (UPDATED) */}
          <div className="header-right">
            <span className="user-name">{props.userDisplayName}</span>

            <div className="user-icon">
              <img src={userLogo} alt="User Logo" />
            </div>
          </div>

        </div>

        {/* BODY */}
        <div className="landing-body">

          <h1 className="landing-title">Customer PO</h1>

          {/* DASHBOARD CARDS (ENHANCED) */}
          <div className="dashboard-container">

            {/* USER DASHBOARD CARD */}
            <div
              className="dashboard-card user-card"
              onClick={() => history.push("/UserDashboard")}
            >
              <div className="card-icon">
                <FontAwesomeIcon icon={faUser} />
              </div>

              <div className="card-text">
                <h3>User Dashboard</h3>
              </div>
            </div>

            {/* APPROVER DASHBOARD CARD */}
            <div
              className="dashboard-card approver-card"
              onClick={() => history.push("/ApproverDashboard")}
            >
              <div className="card-icon">
                <FontAwesomeIcon icon={faUserCheck} />
              </div>

              <div className="card-text">
                <h3>Approver Dashboard</h3>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
};

export default InitiatorLanding;