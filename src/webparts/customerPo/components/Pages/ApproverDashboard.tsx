import * as React from "react";
import { useHistory } from "react-router-dom";

import type { ICustomerPoProps } from "../ICustomerPoProps";

import {
  faBars,
  faEye,
  faPenToSquare,
} from "@fortawesome/free-solid-svg-icons";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";

import CustomerPOOps, {
  ICustomerPOItem,
} from "../../services/BAL/CustomerPOMaster";

import "../Pages/CSS/UserDashboard.scss";

const ApproverDashboard: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();

  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);

  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  const [dashboardData, setDashboardData] = React.useState<ICustomerPOItem[]>(
    [],
  );

  const [filteredData, setFilteredData] = React.useState<ICustomerPOItem[]>([]);

  const [searchText, setSearchText] = React.useState("");

  const [isLoading, setIsLoading] = React.useState(false);

  const [currentPage, setCurrentPage] = React.useState(1);

  const itemsPerPage = 5;

  const toggleSidebar = (): void => {
    setIsSidebarOpen((prev) => !prev);
  };

  const getDashboardData = async (): Promise<void> => {
    setIsLoading(true);

    try {
      const response = await customerPOOps.getCustomerPOData(
        `Status eq 'Pending for Approval'`,
        {
          column: "Created",
          isAscending: false,
        },
        props,
      );

      const loggedInUser = props.userDisplayName?.trim().toLowerCase();

      const filteredApprovals = (response || []).filter(
        (item) => item.CurrentApprover?.trim().toLowerCase() === loggedInUser,
      );

      setDashboardData(filteredApprovals);
      setFilteredData(filteredApprovals);
      setCurrentPage(1);
    } catch (error) {
      console.error("Approver Dashboard Fetch Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    getDashboardData();
  }, []);

  React.useEffect(() => {
    let data = [...dashboardData];

    if (searchText.trim()) {
      const search = searchText.toLowerCase();

      data = data.filter(
        (item) =>
          item.CustomerPORequestID?.toLowerCase().includes(search) ||
          item.PONumber?.toLowerCase().includes(search) ||
          item.CustomerName?.toLowerCase().includes(search) ||
          item.Status?.toLowerCase().includes(search) ||
          item.CurrentApprover?.toLowerCase().includes(search),
      );
    }

    setFilteredData(data);
    setCurrentPage(1);
  }, [searchText, dashboardData]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const changePage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const formatDate = (date?: string | null): string => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <section className="dashboard-wrapper">
      {isLoading && (
        <div className="black-loader-overlay">
          <div className="black-spinner"></div>
        </div>
      )}

      <div className={`dashboard-sidebar ${isSidebarOpen ? "open" : "close"}`}>
        <div className="menu-icon" onClick={toggleSidebar}>
          <FontAwesomeIcon icon={faBars} />
        </div>
      </div>

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div className="header-left">
            <div className="company-logo">
              <img src={sonaLogo} alt="Company Logo" />
            </div>
          </div>

          <div className="header-right">
            <span className="user-name">{props.userDisplayName}</span>

            <div className="user-icon">
              <img src={userLogo} alt="User" />
            </div>
          </div>
        </div>

        <div className="dashboard-body">
          <div className="dashboard-filter-card">
            <input
              className="dashboard-input"
              placeholder="Search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>

          <div className="table-card">
            <div className="table-wrapper">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>View</th>
                    <th>Approve</th>
                    <th>Request ID</th>
                    <th>Request Date</th>
                    <th>Vendor Code</th>
                    <th>Vendor Name</th>
                    <th>PO Number</th>
                    <th>PO Amount</th>
                    <th>Customer Name</th>
                    <th>Pending With</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedData.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="no-data">
                        No records found
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((item) => (
                      <tr key={item.Id || 0}>
                        <td>
                          <button
                            className="action-btn view-btn"
                            onClick={() =>
                              history.push(
                                `/ViewPoRequest/${item.Id}?source=approver`,
                              )
                            }
                          >
                            <FontAwesomeIcon icon={faEye} />
                          </button>
                        </td>

                        <td>
                          <button
                            className="action-btn edit-btn"
                            onClick={() =>
                              history.push(`/ApprovalForm/${item.Id}`)
                            }
                          >
                            <FontAwesomeIcon icon={faPenToSquare} />
                          </button>
                        </td>

                        <td>{item.CustomerPORequestID}</td>

                        <td>{formatDate(item.RequestDate)}</td>

                        <td>{item.VendorCode}</td>

                        <td>{item.VendorName}</td>

                        <td>{item.PONumber}</td>

                        <td>{Number(item.POAmount || 0).toLocaleString()}</td>

                        <td>{item.CustomerName}</td>

                        <td>{item.CurrentApprover || "-"}</td>

                        <td>
                          <span className="status-badge pending-status">
                            {item.Status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {filteredData.length > 0 && (
              <div className="pagination-wrapper">
                <button
                  className="page-btn"
                  disabled={currentPage === 1}
                  onClick={() => changePage(currentPage - 1)}
                >
                  Prev
                </button>

                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i}
                    className={`page-btn ${
                      currentPage === i + 1 ? "active-page" : ""
                    }`}
                    onClick={() => changePage(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}

                <button
                  className="page-btn"
                  disabled={currentPage === totalPages}
                  onClick={() => changePage(currentPage + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ApproverDashboard;
