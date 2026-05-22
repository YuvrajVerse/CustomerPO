import * as React from "react";
import { useHistory } from "react-router-dom";
import type { ICustomerPoProps } from "../ICustomerPoProps";
import Swal from "sweetalert2";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faPlus,
  faEye,
  faPenToSquare,
} from "@fortawesome/free-solid-svg-icons";
import "../Pages/CSS/UserDashboard.scss";
import "../Pages/CSS/CustomerPOLanding.scss";

const UserDashboard: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const toggleSidebar = (): void => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <section className="dashboard-wrapper">
      <div className={`dashboard-sidebar ${isSidebarOpen ? "open" : "close"}`}>
        <div className="menu-icon" onClick={toggleSidebar}>
          <FontAwesomeIcon icon={faBars} />
        </div>

        {isSidebarOpen && (
          <div className="sidebar-content">
            <div className="sidebar-menu active-menu">My Request</div>

            <div className="sidebar-menu">Approved</div>

            <div className="sidebar-menu">Rejected</div>
          </div>
        )}
      </div>

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div className="header-left">
            <div className="company-logo">LOGO</div>
          </div>

          <div className="header-right">
            <span className="user-name">{props.userDisplayName}</span>

            <div className="user-icon">👤</div>
          </div>
        </div>

        <div className="dashboard-body">
          <div className="dashboard-top">
            <h2 className="dashboard-title">User Dashboard</h2>

            <div className="dashboard-actions">
              <input
                type="text"
                placeholder="Search"
                className="dashboard-input"
              />

              <select className="dashboard-select">
                <option>Status</option>
              </select>

              <button
                className="new-po-btn"
                onClick={() => history.push("/NewPoRequest")}
              >
                <FontAwesomeIcon icon={faPlus} />
                <span>New Customer PO</span>
              </button>
            </div>
          </div>

          <div className="table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Update PO Entry</th>
                  <th>CustomerPO ID</th>
                  <th>Request Date</th>
                  <th>vendor code</th>
                  <th>vendor Name</th>
                  <th>PO Number</th>
                  <th>PO Amount</th>
                  <th>Customer Name</th>
                  <th>Pending With</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td>
                    <FontAwesomeIcon icon={faEye} className="table-icon" />
                  </td>

                  <td>
                    <FontAwesomeIcon
                      icon={faPenToSquare}
                      className="table-icon"
                    />
                  </td>

                  <td>CPO/25-26/30671</td>
                  <td>15-Dec-25</td>
                  <td></td>
                  <td></td>
                  <td>476457</td>
                  <td>457457</td>
                  <td></td>
                  <td></td>
                  <td>Update PO Information</td>
                </tr>

                <tr>
                  <td>
                    <FontAwesomeIcon icon={faEye} className="table-icon" />
                  </td>

                  <td>
                    <FontAwesomeIcon
                      icon={faPenToSquare}
                      className="table-icon"
                    />
                  </td>

                  <td>CPO/25-26/30671</td>
                  <td>16-Dec-25</td>
                  <td></td>
                  <td></td>
                  <td>657567</td>
                  <td>5764576</td>
                  <td></td>
                  <td></td>
                  <td>Update PO Information</td>
                </tr>

                <tr>
                  <td>
                    <FontAwesomeIcon icon={faEye} className="table-icon" />
                  </td>

                  <td>
                    <FontAwesomeIcon
                      icon={faPenToSquare}
                      className="table-icon"
                    />
                  </td>

                  <td>CPO/25-26/30671</td>
                  <td>17-Dec-25</td>
                  <td></td>
                  <td></td>
                  <td>76657457</td>
                  <td>56776457</td>
                  <td></td>
                  <td></td>
                  <td>Update PO Information</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};

export default UserDashboard;
