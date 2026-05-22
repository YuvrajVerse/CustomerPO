import * as React from "react";
import { useHistory } from "react-router-dom";
import type { ICustomerPoProps } from "../ICustomerPoProps";

import Swal from "sweetalert2";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faBars, faPlus } from "@fortawesome/free-solid-svg-icons";

import "../Pages/CSS/CustomerPOLanding.scss";

const InitiatorLanding: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();

  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  const toggleSidebar = (): void => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <section className="landing-wrapper">
      <div className={`landing-sidebar ${isSidebarOpen ? "open" : "close"}`}>
        <div className="menu-icon" onClick={toggleSidebar}>
          <FontAwesomeIcon icon={faBars} />
        </div>

        {/* {isSidebarOpen && (
          <div className="sidebar-content">
            <div
              className="sidebar-menu-item"
              onClick={() => {
                Swal.fire({
                  title: "Create New PO",
                  text: "Routing page will be added later",
                  icon: "info",
                });
              }}
            >
              <FontAwesomeIcon icon={faPlus} />

              <span>Create PO</span>
            </div>
          </div>
        )} */}
      </div>

      <div className="landing-main">
        <div className="landing-header">
          <div className="header-left">
            <div className="company-logo">LOGO</div>
          </div>

          <div className="header-right">
            <span className="user-name">{props.userDisplayName}</span>

            <div className="user-icon">👤</div>
          </div>
        </div>

        <div className="landing-body">
          <h1 className="landing-title">Customer PO</h1>

          <div className="dashboard-container">
            <div
              className="dashboard-card"
              // onClick={() => history.push("/UserDashboard")}
            >
              User Dashboard
            </div>

            <div
              className="dashboard-card"
              // onClick={() => history.push("/ApproverDashboard")}
            >
              Approver Dashboard
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default InitiatorLanding;
