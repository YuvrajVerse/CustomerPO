import * as React from "react";
import { faBars } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useHistory, useParams } from "react-router-dom";

import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";

import type { ICustomerPoProps } from "../ICustomerPoProps";

import CustomerPOOps, {
  ICustomerPOItem,
} from "../../services/BAL/CustomerPOMaster";

import SPCRUDOPS from "../../services/DAL/spcrudops";
import EmployeeMasterOps from "../../services/BAL/EmployeeMaster";

import "../Pages/CSS/EditPoRequest.scss";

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

interface IWorkflowHistory {
  CurrentApprover?: string;
  ActionTaken?: string;
  Comment?: string;
  Date?: string;

  ActionBy?: string;
  Action?: string;
  Remarks?: string;
  ActionDate?: string;
}

interface IApproverDetails {
  Id: number;
  Name: string;
  Role: string;
  Level: number;
  status: string;
}

const ViewPoRequest: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();

  const { id } = useParams<IRouteParams>();

  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);

  const employeeMasterOps = React.useMemo(() => EmployeeMasterOps(), []);

  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  const [poData, setPoData] = React.useState<ICustomerPOItem | null>(null);

  const [attachments, setAttachments] = React.useState<any[]>([]);

  const [isLoading, setIsLoading] = React.useState(false);

  const [approverDetails, setApproverDetails] = React.useState<
    IApproverDetails[]
  >([]);

  const [workflowHistory, setWorkflowHistory] = React.useState<
    IWorkflowHistory[]
  >([]);

  const [extraFields, setExtraFields] = React.useState({
    POCategory: "",
    PODescription: "",
    VendorCode: "",
    VendorName: "",
    VendorState: "",
    VendorAddress: "",
    PaymentTerms: "",
    SupplyByDate: "",
    RequesterRemarks: "",
  });

  const [gridRows, setGridRows] = React.useState<IGridRow[]>([]);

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

  // =====================================================
  // BUILD APPROVAL FLOW
  // =====================================================

  const buildApprovalFlow = async (
    employeeData: any,
    workflowData: IWorkflowHistory[] = [],
  ) => {
    try {
      const sp = await SPCRUDOPS();

      const baseApprovers: IApproverDetails[] = [];

      // RM

      if (employeeData.ReportingManagerId || employeeData.RMId) {
        baseApprovers.push({
          Id: employeeData.ReportingManagerId || employeeData.RMId,

          Name: employeeData.ReportingManager || employeeData.RM || "",

          Role: "RM",

          Level: 1,

          status: "pending",
        });
      }

      // HOD

      if (employeeData.HODId) {
        baseApprovers.push({
          Id: employeeData.HODId,

          Name: employeeData.HOD || "",

          Role: "HOD",

          Level: 2,

          status: "pending",
        });
      }

      // MATRIX APPROVERS

      const matrixData = await sp.getData(
        "CustomerPOApprovalMatrix",

        "Title,Role,Approver/Id,Approver/Title,Level/Level",

        "Approver,Level",

        `Status eq 'Active'`,

        { column: "Level", isAscending: true },

        props,
      );

      const matrixApprovers = matrixData.map((item: any, index: number) => ({
        Id: item.Approver?.Id,

        Name: item.Approver?.Title,

        Role: item.Role,

        Level: baseApprovers.length + index + 1,

        status: "pending",
      }));

      const fullFlow = [...baseApprovers, ...matrixApprovers];

      // =====================================================
      // STATUS COLORS
      // =====================================================

      fullFlow.forEach((approver) => {
        approver.status = "pending";

        // APPROVED

        const approvedEntry = workflowData.find(
          (w: any) =>
            (w.ActionBy || "").toLowerCase().trim() ===
              approver.Name.toLowerCase().trim() &&
            (w.Action || "").toLowerCase().trim() === "approved",
        );

        // REJECTED / SENT BACK

        const rejectedEntry = workflowData.find(
          (w: any) =>
            (w.ActionBy || "").toLowerCase().trim() ===
              approver.Name.toLowerCase().trim() &&
            ((w.Action || "").toLowerCase().trim() === "rejected" ||
              (w.Action || "").toLowerCase().trim() === "sent back"),
        );

        // CURRENT APPROVER

        const currentEntry = workflowData.find(
          (w: any) =>
            (w.CurrentApprover || "").toLowerCase().trim() ===
              approver.Name.toLowerCase().trim() &&
            (w.ActionTaken || "").toLowerCase().trim() ===
              "pending for approval",
        );

        if (approvedEntry) {
          approver.status = "approved";
        }

        if (rejectedEntry) {
          approver.status = "rejected";
        }

        if (currentEntry) {
          approver.status = "current";
        }
      });

      console.log("FINAL FLOW", fullFlow);

      setApproverDetails(fullFlow);
    } catch (error) {
      console.log("Approval Flow Error", error);
    }
  };

  // =====================================================
  // GET EMPLOYEE DETAILS
  // =====================================================

  const getEmployeeDetails = async (
    workflowData: IWorkflowHistory[] = [],
  ): Promise<void> => {
    try {
      const response = await employeeMasterOps.getEmployeeMasterData(
        `Employee/EMail eq '${props.userEmail}'`,
        "",
        props,
      );

      if (response.length > 0) {
        const emp = response[0];

        // UPDATE PO DATA

        setPoData((prev: any) => ({
          ...prev,

          RM: emp.ReportingManager || "",

          HOD: emp.HOD || "",

          RMId: emp.ReportingManagerId || null,

          HODId: emp.HODId || null,
        }));

        // BUILD FLOW

        await buildApprovalFlow(emp, workflowData);
      }
    } catch (error) {
      console.log("Employee Fetch Error", error);
    }
  };

  // =====================================================
  // GET PO DATA
  // =====================================================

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

        console.log("FULL PO DATA", data);

        setPoData(data);

        // =====================================================
        // EXTRA FIELDS
        // =====================================================

        setExtraFields({
          POCategory: data.POCategory || "",

          PODescription: data.PODescription || "",

          VendorCode: data.VendorCode || "",

          VendorName: data.VendorName || "",

          VendorState: data.VendorState || "",

          VendorAddress: data.VendorAddress || "",

          PaymentTerms: data.PaymentTerms || "",

          SupplyByDate: data.SupplyByDate
            ? data.SupplyByDate.split("T")[0]
            : "",

          RequesterRemarks: data.RequesterRemarks || "",
        });

        // =====================================================
        // ITEM DETAILS
        // =====================================================

        if (data.ItemDetails) {
          try {
            const parsedRows = JSON.parse(data.ItemDetails);

            console.log("GRID ROWS", parsedRows);

            if (Array.isArray(parsedRows)) {
              setGridRows(parsedRows);
            } else {
              setGridRows([]);
            }
          } catch (error) {
            console.log("ItemDetails Parse Error", error);

            setGridRows([]);
          }
        } else {
          setGridRows([]);
        }

        // =====================================================
        // WORKFLOW HISTORY
        // =====================================================

        let parsedWorkflow: IWorkflowHistory[] = [];

        if (data.WorkflowHistory) {
          try {
            parsedWorkflow = JSON.parse(data.WorkflowHistory);

            console.log("WORKFLOW HISTORY", parsedWorkflow);

            if (Array.isArray(parsedWorkflow)) {
              setWorkflowHistory(parsedWorkflow);
            } else {
              setWorkflowHistory([]);
            }
          } catch (error) {
            console.log("Workflow Parse Error", error);

            setWorkflowHistory([]);
          }
        } else {
          setWorkflowHistory([]);
        }

        // =====================================================
        // GET RM/HOD + BUILD FLOW
        // =====================================================

        await getEmployeeDetails(parsedWorkflow);
      }
    } catch (error) {
      console.log("Fetch Error", error);
    } finally {
      setIsLoading(false);
    }
  };

  // =====================================================
  // ATTACHMENTS
  // =====================================================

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

  // =====================================================
  // HELPERS
  // =====================================================

  const toggleSidebar = (): void => {
    setIsSidebarOpen((prev) => !prev);
  };

  const getRibbonClass = (status: string) => {
    switch (status) {
      case "approved":
        return "approved";

      case "current":
        return "current";

      case "rejected":
        return "rejected";

      default:
        return "pending";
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

  // =====================================================
  // JSX
  // =====================================================

  return (
    <section className="edit-po-wrapper">
      {isLoading && (
        <div className="black-loader-overlay">
          <div className="black-spinner"></div>
        </div>
      )}

      {/* SIDEBAR */}

      <div className={`edit-po-sidebar ${isSidebarOpen ? "open" : "close"}`}>
        <div className="menu-icon" onClick={toggleSidebar}>
          <FontAwesomeIcon icon={faBars} />
        </div>
      </div>

      {/* MAIN */}

      <div className="edit-po-main">
        {/* HEADER */}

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

        {/* BODY */}

        <div className="edit-po-body">
          <div className="page-header">
            <h2 className="page-title">View PO Request</h2>
          </div>

          {/* APPROVAL RIBBON */}

          {/* APPROVAL RIBBON */}
          <div className="approval-ribbon">
            {/* Initiator */}
            {(() => {
              const isSentBack = workflowHistory.some(
                (x: any) =>
                  x.Action === "Sent Back" || x.ActionTaken === "Sent Back",
              );
              const hasAnyHistory = workflowHistory.length > 0;

              let initiatorClass = "pending";
              if (isSentBack) {
                initiatorClass = "current"; // yellow/orange — back at initiator
              } else if (hasAnyHistory) {
                initiatorClass = "approved"; // green — moved forward
              } else {
                initiatorClass = "current"; // yellow — just submitted, at initiator
              }

              return (
                <div className={`ribbon-step ${initiatorClass}`}>
                  {poData?.EmployeeName || "Initiator"}
                </div>
              );
            })()}

            {/* Approvers */}
            {approverDetails.map((approver, index) => {
              const isSentBack = workflowHistory.some(
                (x: any) =>
                  x.Action === "Sent Back" || x.ActionTaken === "Sent Back",
              );

              // If sent back → everyone gray except initiator
              if (isSentBack) {
                return (
                  <div key={index} className="ribbon-step pending">
                    <div>{approver.Name}</div>
                  </div>
                );
              }

              const approverHistory = workflowHistory.find(
                (x: any) =>
                  (x.ActionBy || x.CurrentApprover || "").toLowerCase() ===
                  approver.Name.toLowerCase(),
              );

              let ribbonClass = "pending";

              if (
                approverHistory?.Action === "Rejected" ||
                approverHistory?.ActionTaken === "Rejected"
              ) {
                ribbonClass = "rejected";
              } else if (
                approverHistory?.Action === "Approved" ||
                approverHistory?.ActionTaken === "Approved"
              ) {
                ribbonClass = "approved"; // green
              } else if (
                poData?.CurrentApprover &&
                poData.CurrentApprover.toLowerCase() ===
                  approver.Name.toLowerCase()
              ) {
                ribbonClass = "current"; // yellow/orange — pending with this approver
              }
              // else remains "pending" → gray

              return (
                <div key={index} className={`ribbon-step ${ribbonClass}`}>
                  <div>{approver.Name}</div>
                </div>
              );
            })}
          </div>

          {/* REQUESTOR INFO */}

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

          {/* PURCHASE DETAILS */}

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

              <div className="requestor-field">
                <label>PO Date</label>

                <input
                  type="date"
                  value={poData?.PODate ? poData.PODate.split("T")[0] : ""}
                  disabled
                />
              </div>

              <ReadOnlyField label="PO Amount" value={poData?.POAmount || ""} />

              <div className="requestor-field">
                <label>PO Category</label>

                <input value={extraFields.POCategory} disabled />
              </div>

              <div className="requestor-field">
                <label>PO Description</label>

                <input value={extraFields.PODescription} disabled />
              </div>

              <div className="requestor-field">
                <label>Vendor Name</label>

                <input value={extraFields.VendorName} disabled />
              </div>

              <div className="requestor-field">
                <label>Vendor Code</label>

                <input value={extraFields.VendorCode} disabled />
              </div>

              <div className="requestor-field">
                <label>Vendor State</label>

                <input value={extraFields.VendorState} disabled />
              </div>

              <div className="requestor-field">
                <label>Vendor Address</label>

                <input value={extraFields.VendorAddress} disabled />
              </div>

              <div className="requestor-field">
                <label>Payment Terms</label>

                <input value={extraFields.PaymentTerms} disabled />
              </div>

              <div className="requestor-field">
                <label>Supply By Date</label>

                <input type="date" value={extraFields.SupplyByDate} disabled />
              </div>

              <div className="requestor-field col-span-2">
                <label>Attachments</label>

                <div className="attachment-list">
                  {attachments.length > 0 ? (
                    attachments.map((file, index) => (
                      <a
                        key={index}
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                        className="attachment-link"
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

            {/* ITEM TABLE */}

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
                  {gridRows.length > 0 ? (
                    gridRows.map((row, index) => (
                      <tr key={index}>
                        <td>
                          <input value={row.ItemName || ""} disabled />
                        </td>

                        <td>
                          <input value={row.ItemCode || ""} disabled />
                        </td>

                        <td>
                          <input value={row.PlantUnit || ""} disabled />
                        </td>

                        <td>
                          <input value={row.DeliveryLocation || ""} disabled />
                        </td>

                        <td>
                          <input value={row.Quantity || ""} disabled />
                        </td>

                        <td>
                          <input value={row.Amount || ""} disabled />
                        </td>

                        <td>
                          <input value={row.ItemAmount || ""} disabled />
                        </td>

                        <td>
                          <input value={`${row.GST || ""}%`} disabled />
                        </td>

                        <td>
                          <input value={row.GSTAmount || ""} disabled />
                        </td>

                        <td>
                          <input value={row.TotalAmount || ""} disabled />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={10} className="no-history">
                        No Item Details Available
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* REMARKS */}

            {/* <div className="remarks-section">
              <div className="requestor-field remarks-field">
                <label>Requester Remarks</label>

                <textarea value={extraFields.RequesterRemarks} disabled />
              </div>
            </div> */}

            {/* WORKFLOW HISTORY */}

            <div className="workflow-history-container">
              <div className="workflow-heading">Workflow History</div>

              <div className="workflow-table-wrapper">
                <table className="workflow-table">
                  <thead>
                    <tr>
                      <th>Action By</th>
                      <th>Action Taken</th>
                      <th>Date</th>
                      <th>Comment</th>
                    </tr>
                  </thead>

                  <tbody>
                    {workflowHistory.length > 0 ? (
                      workflowHistory.map((item: any, index: number) => (
                        <tr key={index}>
                          <td>
                            {item.CurrentApprover || item.ActionBy || "-"}
                          </td>

                          <td>{item.ActionTaken || item.Action || "-"}</td>

                          <td>
                            {item.Date || item.ActionDate
                              ? new Date(
                                  item.Date || item.ActionDate,
                                ).toLocaleString("en-GB")
                              : "-"}
                          </td>

                          <td>{item.Comment || item.Remarks || "-"}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="no-history">
                          No Workflow History Available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* BUTTON */}

            <div className="bottom-btn-wrapper">
              <button
                className="exit-btn"
                onClick={() => history.push("/UserDashboard")}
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

export default ViewPoRequest;
