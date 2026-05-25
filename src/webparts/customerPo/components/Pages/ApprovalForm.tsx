import * as React from "react";
import { faBars } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useHistory, useParams } from "react-router-dom";
import Swal from "sweetalert2";

import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";

import type { ICustomerPoProps } from "../ICustomerPoProps";

import CustomerPOOps, {
  ICustomerPOItem,
} from "../../services/BAL/CustomerPOMaster";

import "../Pages/CSS/ApprovalForm.scss";

interface IRouteParams {
  id: string;
}

interface IGridRow {
  id: number;
  ItemName: string;
  ItemCode: string;
  PlantUnit: string;
  DeliveryLocation: string;
  Quantity: string;
  Amount: string;
  ItemAmount: string;
  GST: string;
  GSTAmount: string;
  TotalAmount: string;
}

const ApprovalForm: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();

  const { id } = useParams<IRouteParams>();

  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);

  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  const [isLoading, setIsLoading] = React.useState(false);

  const [poData, setPoData] = React.useState<ICustomerPOItem | null>(null);

  const [gridRows, setGridRows] = React.useState<IGridRow[]>([]);

  const [attachments, setAttachments] = React.useState<any[]>([]);

  const [approverRemarks, setApproverRemarks] = React.useState("");

  const documentLibraryName = "CustomerPODocs";

  const getFolderName = (): string => {
    return `PO_${id}`;
  };

  const getFolderServerRelativeUrl = (): string => {
    return `${props.currentSPContext.pageContext.web.serverRelativeUrl}/${documentLibraryName}/${getFolderName()}`;
  };

  React.useEffect(() => {
    if (id) {
      getPOData();
      getAttachmentsFromLibrary();
    }
  }, [id]);

  const getPOData = async (): Promise<void> => {
    setIsLoading(true);

    try {
      const response = await customerPOOps.getCustomerPOData(
        `Id eq ${id}`,
        {
          column: "Id",
          isAscending: false,
        },
        props,
      );

      if (response.length > 0) {
        const data = response[0];

        setPoData(data);

        if (data.ItemDetails) {
          try {
            const parsedRows = JSON.parse(data.ItemDetails);

            if (Array.isArray(parsedRows)) {
              setGridRows(parsedRows);
            }
          } catch (error) {
            console.log("Item Parse Error", error);
          }
        }
      }
    } catch (error) {
      console.log("Fetch Error", error);

      Swal.fire({
        title: "Error",
        text: "Failed to fetch data",
        icon: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getAttachmentsFromLibrary = async (): Promise<void> => {
    try {
      const webUrl = props.currentSPContext.pageContext.web.absoluteUrl;

      const endpoint = `${webUrl}/_api/web/GetFolderByServerRelativeUrl('${getFolderServerRelativeUrl()}')/Files`;

      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          Accept: "application/json;odata=verbose",
        },
      });

      const result = await response.json();

      if (result?.d?.results) {
        const files = result.d.results.map((file: any) => ({
          name: file.Name,
          url: `${webUrl}${file.ServerRelativeUrl}`,
        }));

        setAttachments(files);
      } else {
        setAttachments([]);
      }
    } catch (error) {
      console.log("Attachment Fetch Error", error);

      setAttachments([]);
    }
  };

  const toggleSidebar = (): void => {
    setIsSidebarOpen((prev) => !prev);
  };

  const buildWorkflowHistory = (action: string, remarks: string): string => {
    let existingHistory: any[] = [];

    try {
      existingHistory = poData?.WorkflowHistory
        ? JSON.parse(poData.WorkflowHistory)
        : [];
    } catch (error) {
      existingHistory = [];
    }

    existingHistory.push({
      Action: action,
      ActionBy: props.userDisplayName,
      ActionDate: new Date().toISOString(),
      Remarks: remarks,
    });

    return JSON.stringify(existingHistory);
  };

  const getNextApprover = (): string => {
    if (
      props.userDisplayName?.trim().toLowerCase() ===
      poData?.RM?.trim().toLowerCase()
    ) {
      return poData?.HOD || "";
    }

    return "";
  };

  const handleAction = async (
    action: "Approved" | "Rejected" | "Sent Back",
  ): Promise<void> => {
    try {
      setIsLoading(true);

      let updatedStatus:
        | "Approved"
        | "Rejected"
        | "Sent Back"
        | "Pending for Approval" = action;

      let currentApprover = "";

      // RM APPROVES → SEND TO HOD
      if (action === "Approved") {
        const nextApprover = getNextApprover();

        if (nextApprover) {
          updatedStatus = "Pending for Approval";
          currentApprover = nextApprover;
        } else {
          // FINAL APPROVAL
          updatedStatus = "Approved";
          currentApprover = "";
        }
      }

      // REJECT
      if (action === "Rejected") {
        updatedStatus = "Rejected";
        currentApprover = "";
      }

      // SEND BACK
      if (action === "Sent Back") {
        updatedStatus = "Sent Back";
        currentApprover = "";
      }

      await customerPOOps.updateCustomerPO(
        Number(id),
        {
          Status: updatedStatus,
          CurrentApprover: currentApprover,
          ApproverRemarks: approverRemarks,
          WorkflowHistory: buildWorkflowHistory(action, approverRemarks),
        },
        props,
      );

      Swal.fire({
        title: "Success",
        text:
          action === "Approved"
            ? "PO Approved Successfully"
            : action === "Rejected"
              ? "PO Rejected Successfully"
              : "PO Sent Back Successfully",
        icon: "success",
      });

      history.push("/ApproverDashboard");
    } catch (error) {
      console.log("Approval Action Error", error);

      Swal.fire({
        title: "Error",
        text: "Something went wrong",
        icon: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const ReadOnlyField: React.FC<{
    label: string;
    value: string | number;
  }> = ({ label, value }) => (
    <div className="requestor-field">
      <label>{label}</label>

      <input type="text" value={value || ""} disabled />
    </div>
  );

  return (
    <section className="edit-po-wrapper">
      {isLoading && (
        <div className="black-loader-overlay">
          <div className="black-spinner"></div>
        </div>
      )}

      <div className={`edit-po-sidebar ${isSidebarOpen ? "open" : "close"}`}>
        <div className="menu-icon" onClick={toggleSidebar}>
          <FontAwesomeIcon icon={faBars} />
        </div>
      </div>

      <div className="edit-po-main">
        <div className="edit-po-header">
          <div className="header-left">
            <div className="company-logo">
              <img src={sonaLogo} alt="Company Logo" />
            </div>
          </div>

          <div className="header-right">
            <span className="user-name">{props.userDisplayName}</span>

            <div className="user-icon">
              <img src={userLogo} alt="User Logo" />
            </div>
          </div>
        </div>

        <div className="edit-po-body">
          <div className="page-header">
            <h2 className="page-title">Approval Form</h2>
          </div>

          <div className="form-container">
            <div className="section-heading">Requestor Information</div>

            <div className="requestor-grid">
              <ReadOnlyField
                label="Employee Code"
                value={poData?.EmployeeCode || ""}
              />

              <ReadOnlyField
                label="Employee Name"
                value={poData?.EmployeeName || ""}
              />

              <ReadOnlyField
                label="Department"
                value={poData?.Department || ""}
              />

              <ReadOnlyField
                label="Employee Status"
                value={poData?.EmployeeStatus || ""}
              />

              <ReadOnlyField label="Division" value={poData?.Division || ""} />

              <ReadOnlyField label="Location" value={poData?.Location || ""} />

              <ReadOnlyField
                label="Contact No"
                value={poData?.ContactNo || ""}
              />

              <ReadOnlyField
                label="Request Date"
                value={poData?.RequestDate || ""}
              />

              <ReadOnlyField label="Email" value={poData?.Email || ""} />

              <ReadOnlyField label="RM" value={poData?.RM || ""} />

              <ReadOnlyField label="HOD" value={poData?.HOD || ""} />
            </div>
          </div>

          <div className="form-container">
            <div className="section-heading black-heading">
              Purchase Order Details Entry
            </div>

            <div className="basic-po-grid">
              <ReadOnlyField label="PO Number" value={poData?.PONumber || ""} />

              <ReadOnlyField
                label="Customer Name"
                value={poData?.CustomerName || ""}
              />

              <ReadOnlyField label="PO Date" value={poData?.PODate || ""} />

              <ReadOnlyField label="PO Amount" value={poData?.POAmount || ""} />

              <ReadOnlyField
                label="PO Category"
                value={poData?.POCategory || ""}
              />

              <ReadOnlyField
                label="PO Description"
                value={poData?.PODescription || ""}
              />

              <ReadOnlyField
                label="Vendor Name"
                value={poData?.VendorName || ""}
              />

              <ReadOnlyField
                label="Vendor Code"
                value={poData?.VendorCode || ""}
              />

              <ReadOnlyField
                label="Vendor State"
                value={poData?.VendorState || ""}
              />

              <ReadOnlyField
                label="Vendor Address"
                value={poData?.VendorAddress || ""}
              />

              <ReadOnlyField
                label="Payment Terms"
                value={poData?.PaymentTerms || ""}
              />

              <ReadOnlyField
                label="Supply By Date"
                value={poData?.SupplyByDate || ""}
              />

              <div className="requestor-field col-span-2 attachment-field">
                <label>Attachments</label>

                <div className="attachment-list">
                  {attachments.length > 0 ? (
                    attachments.map((file, index) => (
                      <a
                        key={index}
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {file.name}
                      </a>
                    ))
                  ) : (
                    <span>No Attachments</span>
                  )}
                </div>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="po-table">
                <thead>
                  <tr>
                    <th>Item Name</th>
                    <th>Item Code</th>
                    <th>Plant / Unit</th>
                    <th>Delivery Location</th>
                    <th>Quantity</th>
                    <th>Amount</th>
                    <th>Item Amount</th>
                    <th>GST</th>
                    <th>GST Amount</th>
                    <th>Total Amount</th>
                  </tr>
                </thead>

                <tbody>
                  {gridRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <input value={row.ItemName} readOnly />
                      </td>

                      <td>
                        <input value={row.ItemCode} readOnly />
                      </td>

                      <td>
                        <input value={row.PlantUnit} readOnly />
                      </td>

                      <td>
                        <input value={row.DeliveryLocation} readOnly />
                      </td>

                      <td>
                        <input value={row.Quantity} readOnly />
                      </td>

                      <td>
                        <input value={row.Amount} readOnly />
                      </td>

                      <td>
                        <input value={row.ItemAmount} readOnly />
                      </td>

                      <td>
                        <input value={row.GST} readOnly />
                      </td>

                      <td>
                        <input value={row.GSTAmount} readOnly />
                      </td>

                      <td>
                        <input value={row.TotalAmount} readOnly />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="remarks-section">
              <div className="requestor-field remarks-field">
                <label>Requester Remarks</label>

                <textarea value={poData?.RequesterRemarks || ""} disabled />
              </div>

              <div className="requestor-field remarks-field">
                <label>Approver Remarks</label>

                <textarea
                  value={approverRemarks}
                  onChange={(e) => setApproverRemarks(e.target.value)}
                  placeholder="Enter Approver Remarks"
                />
              </div>
            </div>

            <div className="bottom-btn-wrapper">
              <button
                className="sendback-btn"
                disabled={isLoading}
                onClick={() => handleAction("Sent Back")}
              >
                Send Back
              </button>

              <button
                className="approve-btn"
                disabled={isLoading}
                onClick={() => handleAction("Approved")}
              >
                Approve
              </button>

              <button
                className="reject-btn"
                disabled={isLoading}
                onClick={() => handleAction("Rejected")}
              >
                Reject
              </button>

              <button
                className="exit-btn"
                onClick={() => history.push("/ApproverDashboard")}
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ApprovalForm;
