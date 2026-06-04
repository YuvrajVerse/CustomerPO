import * as React from "react";
import { useHistory } from "react-router-dom";
import type { ICustomerPoProps } from "../ICustomerPoProps";
import {faBars,faPlus,faEye,faPenToSquare,faFileSignature,} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";
import CustomerPOOps, {ICustomerPOItem,} from "../../services/BAL/CustomerPOMaster";
import "../Pages/CSS/UserDashboard.scss";

  const UserDashboard: React.FC<ICustomerPoProps> = (props) => {const history = useHistory();
  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const [dashboardData, setDashboardData] = React.useState<ICustomerPOItem[]>([],);
  const [filteredData, setFilteredData] = React.useState<ICustomerPOItem[]>([]);
  const [searchText, setSearchText] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("All");
  const [isLoading, setIsLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("Requester Dashboard");
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 5;
  const toggleSidebar = (): void => {setIsSidebarOpen((prev) => !prev);};
  const getDashboardData = async (): Promise<void> => {
    setIsLoading(true);

    try {
      const response = await customerPOOps.getCustomerPOData(
        `Email eq '${props.userEmail}'`,
        { column: "Created", isAscending: false },
        props,
      );

      setDashboardData(response || []);
    } catch (error) {
      console.error("Dashboard Fetch Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    if (props.userEmail) getDashboardData();
  }, [props.userEmail]);

  React.useEffect(() => {
    let data = [...dashboardData];

    if (activeTab === "Requester Dashboard") {
      data = data.filter(
        (item) =>
          [
            "Saved as Draft",
            "Pending for Approval",
            "Update PO Information",
            "Sent Back",
          ].indexOf(item.Status || "") !== -1,
      );
    }

    if (activeTab === "Approved") {
      data = data.filter((item) => item.Status === "Approved");
    }

    if (activeTab === "Rejected") {
      data = data.filter((item) => item.Status === "Rejected");
    }

    if (searchText.trim()) {
      const search = searchText.toLowerCase();

      data = data.filter(
        (item) =>
          item.CustomerPORequestID?.toLowerCase().includes(search) ||
          item.PONumber?.toLowerCase().includes(search) ||
          item.CustomerName?.toLowerCase().includes(search) ||
          item.Status?.toLowerCase().includes(search),
      );
    }

    if (statusFilter !== "All") {
      data = data.filter((item) => item.Status === statusFilter);
    }

    setFilteredData(data);
    setCurrentPage(1);
  }, [searchText, statusFilter, dashboardData, activeTab]);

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

  const getPageNumbers = (): (number | string)[] => {
    const delta = 2;
    const pages: (number | string)[] = [];
    const left = Math.max(2, currentPage - delta);
    const right = Math.min(totalPages - 1, currentPage + delta);

    pages.push(1);

    if (left > 2) pages.push("...");

    for (let i = left; i <= right; i++) {
      pages.push(i);
    }

    if (right < totalPages - 1) pages.push("...");

    if (totalPages > 1) pages.push(totalPages);

    return pages;
  };

  const formatDate = (date?: string | null): string => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (status: string): string => {
    switch (status) {
      case "Saved as Draft":
        return "draft-status";

      case "Rejected":
        return "rejected-status";

      case "Approved":
        return "approved-status";

      default:
        return "pending-status";
    }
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

        {isSidebarOpen && (
          // ✅ ONLY CHANGE — sidebar-menu → sidebar-menu-wrapper
          <div className="sidebar-menu-wrapper">
            <div
              className={`sidebar-item ${
                activeTab === "Requester Dashboard" ? "active-tab" : ""
              }`}
              onClick={() => {
                setActiveTab("Requester Dashboard");
                setStatusFilter("All");
              }}
            >
              Requester Dashboard
            </div>

            <div
              className={`sidebar-item ${
                activeTab === "Approved" ? "active-tab" : ""
              }`}
              onClick={() => {
                setActiveTab("Approved");
                setStatusFilter("All");
              }}
            >
              Approved
            </div>

            <div
              className={`sidebar-item ${
                activeTab === "Rejected" ? "active-tab" : ""
              }`}
              onClick={() => {
                setActiveTab("Rejected");
                setStatusFilter("All");
              }}
            >
              Rejected
            </div>
          </div>
        )}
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
          <div className="dashboard-top">
            <h2 className="dashboard-title">{activeTab}</h2>
          </div>

          <div className="dashboard-filter-card">
            <input
              className="dashboard-input"
              placeholder="Search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />

            {activeTab === "Requester Dashboard" && (
              <select
                className="dashboard-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">Status</option>

                <option value="Saved as Draft">Saved as Draft</option>

                <option value="Update PO Information">
                  Update PO Information
                </option>

                <option value="Pending for Approval">
                  Pending for Approval
                </option>

                <option value="Sent Back">Sent Back</option>
              </select>
            )}

            <button
              className="new-po-btn"
              onClick={() => history.push("/NewPoRequest")}
            >
              <FontAwesomeIcon icon={faPlus} />
              <span>Add New PO Request</span>
            </button>
          </div>

          <div className="table-card">
            <div className="table-wrapper">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>View</th>
                    <th>{activeTab === "Approved" ? "PO Amendment" : "Update PO Entry"}</th>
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
                                `/ViewPoRequest/${item.Id}?source=user`,
                              )
                            }
                          >
                            <FontAwesomeIcon icon={faEye} />
                          </button>
                        </td>
                        <td>
                          {activeTab === "Approved" ? (
                            <button
                              className="action-btn amendment-btn"
                              title="PO Amendment"
                              type="button"
                            >
                              <FontAwesomeIcon icon={faFileSignature} />
                            </button>
                          ) : (
                            item.Status !== "Pending for Approval" &&
                            item.Status !== "Rejected" &&
                            item.Status !== "Approved" && (
                              <button
                                className="action-btn edit-btn"
                                onClick={() =>
                                  history.push(`/EditPoRequest/${item.Id}`)
                                }
                              >
                                <FontAwesomeIcon icon={faPenToSquare} />
                              </button>
                            )
                          )}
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
                          <span
                            className={`status-badge ${getStatusClass(item.Status)}`}
                          >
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

                {getPageNumbers().map((page, i) =>
                  page === "..." ? (
                    <span key={`ellipsis-${i}`} className="page-ellipsis">
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      className={`page-btn ${
                        currentPage === page ? "active-page" : ""
                      }`}
                      onClick={() => changePage(page as number)}
                    >
                      {page}
                    </button>
                  ),
                )}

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

export default UserDashboard;
