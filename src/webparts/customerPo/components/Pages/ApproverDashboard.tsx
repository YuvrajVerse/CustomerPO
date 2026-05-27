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

// ================= TYPES =================

type TabType =
  | "Approval Dashboard"
  | "Approved"
  | "Rejected";

interface IWorkflowHistoryEntry {
  Action?: string;
  ActionBy?: string;
  ActionDate?: string;
  Remarks?: string;
  CurrentApprover?: string;
  CurrentStatus?: string;
}

// ================= HELPERS =================

const parseWorkflowHistory = (
  raw?: string | null,
): IWorkflowHistoryEntry[] => {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);

    return Array.isArray(parsed)
      ? parsed
      : [];
  } catch {
    return [];
  }
};

const userTookAction = (
  item: ICustomerPOItem,
  loggedInUser: string,
  action: "Approved" | "Rejected",
): boolean => {
  const history = parseWorkflowHistory(
    item.WorkflowHistory,
  );

  return history.some(
    (entry) =>
      entry.ActionBy
        ?.trim()
        .toLowerCase() ===
        loggedInUser &&
      entry.Action
        ?.trim()
        .toLowerCase() ===
        action.toLowerCase(),
  );
};

// ================= COMPONENT =================

const ApproverDashboard: React.FC<
  ICustomerPoProps
> = (props) => {
  const history = useHistory();

  const customerPOOps = React.useMemo(
    () => CustomerPOOps(),
    [],
  );

  const [isSidebarOpen, setIsSidebarOpen] =
    React.useState(true);

  const [dashboardData, setDashboardData] =
    React.useState<ICustomerPOItem[]>(
      [],
    );

  const [filteredData, setFilteredData] =
    React.useState<ICustomerPOItem[]>(
      [],
    );

  const [searchText, setSearchText] =
    React.useState("");

  const [isLoading, setIsLoading] =
    React.useState(false);

  const [currentPage, setCurrentPage] =
    React.useState(1);

  const [activeTab, setActiveTab] =
    React.useState<TabType>(
      "Approval Dashboard",
    );

  const itemsPerPage = 5;

  // ================= SIDEBAR =================

  const toggleSidebar = (): void => {
    setIsSidebarOpen((prev) => !prev);
  };

  // ================= FETCH DATA =================

  const getDashboardData =
    async (): Promise<void> => {
      setIsLoading(true);

      try {
        const response =
          await customerPOOps.getCustomerPOData(
            "",
            {
              column: "Created",
              isAscending: false,
            },
            props,
          );

        setDashboardData(response || []);
      } catch (error) {
        console.error(
          "Approver Dashboard Fetch Error:",
          error,
        );
      } finally {
        setIsLoading(false);
      }
    };

  React.useEffect(() => {
    getDashboardData();
  }, []);

  // ================= FILTERING =================

  React.useEffect(() => {
    let data = [...dashboardData];

    const loggedInUser =
      props.userDisplayName
        ?.trim()
        .toLowerCase() || "";

    // ===== APPROVAL DASHBOARD =====

    if (
      activeTab ===
      "Approval Dashboard"
    ) {
      data = data.filter(
        (item) =>
          item.Status ===
            "Pending for Approval" &&
          item.CurrentApprover
            ?.trim()
            .toLowerCase() ===
            loggedInUser,
      );
    }

    // ===== APPROVED =====

    if (activeTab === "Approved") {
      data = data.filter((item) =>
        userTookAction(
          item,
          loggedInUser,
          "Approved",
        ),
      );
    }

    // ===== REJECTED =====

    if (activeTab === "Rejected") {
      data = data.filter((item) =>
        userTookAction(
          item,
          loggedInUser,
          "Rejected",
        ),
      );
    }

    // ===== SEARCH =====

    if (searchText.trim()) {
      const search =
        searchText.toLowerCase();

      data = data.filter(
        (item) =>
          (item.CustomerPORequestID ||
            "")
            .toLowerCase()
            .includes(search) ||
          (item.PONumber || "")
            .toLowerCase()
            .includes(search) ||
          (item.CustomerName || "")
            .toLowerCase()
            .includes(search) ||
          (item.Status || "")
            .toLowerCase()
            .includes(search) ||
          (item.CurrentApprover || "")
            .toLowerCase()
            .includes(search),
      );
    }

    setFilteredData(data);

    setCurrentPage(1);
  }, [
    searchText,
    dashboardData,
    activeTab,
    props.userDisplayName,
  ]);

  // ================= PAGINATION =================

  const totalPages = Math.ceil(
    filteredData.length /
      itemsPerPage,
  );

  const paginatedData =
    filteredData.slice(
      (currentPage - 1) *
        itemsPerPage,
      currentPage * itemsPerPage,
    );

  const changePage = (
    page: number,
  ): void => {
    if (
      page >= 1 &&
      page <= totalPages
    ) {
      setCurrentPage(page);
    }
  };

  // ================= FORMATTERS =================

  const formatDate = (
    date?: string | null,
  ): string => {
    if (!date) return "-";

    return new Date(
      date,
    ).toLocaleDateString(
      "en-GB",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      },
    );
  };

  const getStatusClass = (
    status: string,
  ): string => {
    switch (status) {
      case "Approved":
        return "approved-status";

      case "Rejected":
        return "rejected-status";

      default:
        return "pending-status";
    }
  };

  // ================= JSX =================

  return (
    <section className="dashboard-wrapper">
      {isLoading && (
        <div className="black-loader-overlay">
          <div className="black-spinner"></div>
        </div>
      )}

      {/* ================= SIDEBAR ================= */}

      <div
        className={`dashboard-sidebar ${
          isSidebarOpen
            ? "open"
            : "close"
        }`}
      >
        <div
          className="menu-icon"
          onClick={toggleSidebar}
        >
          <FontAwesomeIcon
            icon={faBars}
          />
        </div>

        {isSidebarOpen && (
          <div className="sidebar-menu-wrapper">
            <div
              className={`sidebar-item ${
                activeTab ===
                "Approval Dashboard"
                  ? "active-tab"
                  : ""
              }`}
              onClick={() =>
                setActiveTab(
                  "Approval Dashboard",
                )
              }
            >
              Approval Dashboard
            </div>

            <div
              className={`sidebar-item ${
                activeTab ===
                "Approved"
                  ? "active-tab"
                  : ""
              }`}
              onClick={() =>
                setActiveTab(
                  "Approved",
                )
              }
            >
              Approved
            </div>

            <div
              className={`sidebar-item ${
                activeTab ===
                "Rejected"
                  ? "active-tab"
                  : ""
              }`}
              onClick={() =>
                setActiveTab(
                  "Rejected",
                )
              }
            >
              Rejected
            </div>
          </div>
        )}
      </div>

      {/* ================= MAIN ================= */}

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div className="header-left">
            <div className="company-logo">
              <img
                src={sonaLogo}
                alt="Company Logo"
              />
            </div>
          </div>

          <div className="header-right">
            <span className="user-name">
              {
                props.userDisplayName
              }
            </span>

            <div className="user-icon">
              <img
                src={userLogo}
                alt="User"
              />
            </div>
          </div>
        </div>

        <div className="dashboard-body">
          <div className="dashboard-top">
            <h2 className="dashboard-title">
              {activeTab}
            </h2>
          </div>

          {/* ================= SEARCH ================= */}

          <div className="dashboard-filter-card">
            <input
              className="dashboard-input"
              placeholder="Search"
              value={searchText}
              onChange={(e) =>
                setSearchText(
                  e.target.value,
                )
              }
            />
          </div>

          {/* ================= TABLE ================= */}

          <div className="table-card">
            <div className="table-wrapper">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>View</th>

                    {activeTab ===
                      "Approval Dashboard" && (
                      <th>
                        Approve
                      </th>
                    )}

                    <th>
                      Request ID
                    </th>

                    <th>
                      Request Date
                    </th>

                    <th>
                      Vendor Code
                    </th>

                    <th>
                      Vendor Name
                    </th>

                    <th>
                      PO Number
                    </th>

                    <th>
                      PO Amount
                    </th>

                    <th>
                      Customer Name
                    </th>

                    <th>
                      Pending With
                    </th>

                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedData.length ===
                  0 ? (
                    <tr>
                      <td
                        colSpan={
                          activeTab ===
                          "Approval Dashboard"
                            ? 11
                            : 10
                        }
                        className="no-data"
                      >
                        No records
                        found
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map(
                      (item) => (
                        <tr
                          key={
                            item.Id ||
                            0
                          }
                        >
                          {/* VIEW */}

                          <td>
                            <button
                              className="action-btn view-btn"
                              onClick={() =>
                                history.push(
                                  `/ViewPoRequest/${item.Id}?source=approver`,
                                )
                              }
                            >
                              <FontAwesomeIcon
                                icon={
                                  faEye
                                }
                              />
                            </button>
                          </td>

                          {/* APPROVE */}

                          {activeTab ===
                            "Approval Dashboard" && (
                            <td>
                              <button
                                className="action-btn edit-btn"
                                onClick={() =>
                                  history.push(
                                    `/ApprovalForm/${item.Id}`,
                                  )
                                }
                              >
                                <FontAwesomeIcon
                                  icon={
                                    faPenToSquare
                                  }
                                />
                              </button>
                            </td>
                          )}

                          <td>
                            {
                              item.CustomerPORequestID
                            }
                          </td>

                          <td>
                            {formatDate(
                              item.RequestDate,
                            )}
                          </td>

                          <td>
                            {
                              item.VendorCode
                            }
                          </td>

                          <td>
                            {
                              item.VendorName
                            }
                          </td>

                          <td>
                            {
                              item.PONumber
                            }
                          </td>

                          <td>
                            {Number(
                              item.POAmount ||
                                0,
                            ).toLocaleString()}
                          </td>

                          <td>
                            {
                              item.CustomerName
                            }
                          </td>

                          <td>
                            {item.CurrentApprover ||
                              "-"}
                          </td>

                          <td>
                            <span
                              className={`status-badge ${getStatusClass(
                                item.Status,
                              )}`}
                            >
                              {
                                item.Status
                              }
                            </span>
                          </td>
                        </tr>
                      ),
                    )
                  )}
                </tbody>
              </table>
            </div>

            {/* ================= PAGINATION ================= */}

            {filteredData.length >
              0 && (
              <div className="pagination-wrapper">
                <button
                  className="page-btn"
                  disabled={
                    currentPage ===
                    1
                  }
                  onClick={() =>
                    changePage(
                      currentPage -
                        1,
                    )
                  }
                >
                  Prev
                </button>

                {[...Array(totalPages)].map(
                  (_, i) => (
                    <button
                      key={i}
                      className={`page-btn ${
                        currentPage ===
                        i + 1
                          ? "active-page"
                          : ""
                      }`}
                      onClick={() =>
                        changePage(
                          i + 1,
                        )
                      }
                    >
                      {i + 1}
                    </button>
                  ),
                )}

                <button
                  className="page-btn"
                  disabled={
                    currentPage ===
                    totalPages
                  }
                  onClick={() =>
                    changePage(
                      currentPage +
                        1,
                    )
                  }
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