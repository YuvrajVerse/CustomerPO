import * as React from "react";
import { faBars } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useHistory, useParams, useLocation } from "react-router-dom";
import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";
import type { ICustomerPoProps } from "../ICustomerPoProps";
import CustomerPOOps, {
  ICustomerPOItem,
} from "../../services/BAL/CustomerPOMaster";
import SPCRUDOPS from "../../services/DAL/spcrudops";
import EmployeeMasterOps from "../../services/BAL/EmployeeMaster";
import "../Pages/CSS/ViewPoRequest.scss";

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
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const source = searchParams.get("source");
  const { id } = useParams<IRouteParams>();
  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);
  const employeeMasterOps = React.useMemo(() => EmployeeMasterOps(), []);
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

  const buildApprovalFlow = async (
    employeeData: any,
    workflowData: IWorkflowHistory[] = [],
  ) => {
    try {
      const sp = await SPCRUDOPS();
      const baseApprovers: IApproverDetails[] = [];

      if (employeeData.ReportingManagerId || employeeData.RMId) {
        baseApprovers.push({
          Id: employeeData.ReportingManagerId || employeeData.RMId,
          Name: employeeData.ReportingManager || employeeData.RM || "",
          Role: "RM",
          Level: 1,
          status: "pending",
        });
      }

      if (employeeData.HODId) {
        baseApprovers.push({
          Id: employeeData.HODId,
          Name: employeeData.HOD || "",
          Role: "HOD",
          Level: 2,
          status: "pending",
        });
      }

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

      fullFlow.forEach((approver) => {
        approver.status = "pending";

        const approvedEntry = workflowData.find(
          (w: any) =>
            (w.ActionBy || "").toLowerCase().trim() ===
              approver.Name.toLowerCase().trim() &&
            (w.Action || "").toLowerCase().trim() === "approved",
        );

        const rejectedEntry = workflowData.find(
          (w: any) =>
            (w.ActionBy || "").toLowerCase().trim() ===
              approver.Name.toLowerCase().trim() &&
            ((w.Action || "").toLowerCase().trim() === "rejected" ||
              (w.Action || "").toLowerCase().trim() === "sent back"),
        );

        const currentEntry = workflowData.find(
          (w: any) =>
            (w.CurrentApprover || "").toLowerCase().trim() ===
              approver.Name.toLowerCase().trim() &&
            (w.ActionTaken || "").toLowerCase().trim() ===
              "pending for approval",
        );

        if (approvedEntry) approver.status = "approved";
        if (rejectedEntry) approver.status = "rejected";
        if (currentEntry) approver.status = "current";
      });

      console.log("FINAL FLOW", fullFlow);
      setApproverDetails(fullFlow);
    } catch (error) {
      console.log("Approval Flow Error", error);
    }
  };

  const getEmployeeDetails = async (
    workflowData: IWorkflowHistory[] = [],
    requesterEmail?: string,
  ): Promise<void> => {
    try {
      const emailToUse = requesterEmail || props.userEmail;
      const response = await employeeMasterOps.getEmployeeMasterData(
        `Employee/EMail eq '${emailToUse}'`,
        "",
        props,
      );

      if (response.length > 0) {
        const emp = response[0];

        setPoData((prev: any) => ({
          ...prev,
          RM: emp.ReportingManager || "",
          HOD: emp.HOD || "",
          RMId: emp.ReportingManagerId || null,
          HODId: emp.HODId || null,
        }));

        await buildApprovalFlow(emp, workflowData);
      }
    } catch (error) {
      console.log("Employee Fetch Error", error);
    }
  };

  const getPOData = async (): Promise<void> => {
    setIsLoading(true);

    try {
      const response = await customerPOOps.getCustomerPOData(
        `Id eq ${id}`,
        { column: "Id", isAscending: false },
        props,
      );

      if (response.length > 0) {
        const data = response[0];
        console.log("FULL PO DATA", data);
        setPoData(data);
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

        await getEmployeeDetails(parsedWorkflow, data.Email);
      }
    } catch (error) {
      console.log("Fetch Error", error);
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
        headers: { Accept: "application/json;odata=verbose" },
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

  const InfoField: React.FC<{ label: string; value: string | number }> = ({
    label,
    value,
  }) => (
    <div className="info-field">
      <div className="info-row">
        <span className="label">{label}</span>
        <span className="colon">:</span>
        <span className="value">{isLoading ? "Loading..." : value || "-"}</span>
      </div>
    </div>
  );

  return (
    <section className="view-po-wrapper">
      {isLoading && (
        <div className="black-loader-overlay">
          <div className="black-spinner"></div>
        </div>
      )}

      <div className="view-po-main">
        <div className="view-po-header">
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

        <div className="view-po-body">
          <div className="page-header">
            <h2 className="page-title">View PO Request</h2>
          </div>

          <div className="approval-ribbon">
            {(() => {
              const norm = (s: string) => (s || "").toLowerCase().trim();

              const lastEntry = workflowHistory[workflowHistory.length - 1];
              const lastAction = norm(
                lastEntry?.ActionTaken || lastEntry?.Action || "",
              );

              const isDraft = poData?.Status === "Saved as Draft";
              const isSentBack = lastAction === "sent back";
              const isResubmitted = lastAction === "submitted";
              const isWithRequester =
                isDraft ||
                poData?.Status === "Update PO Information" ||
                isSentBack;

              // Count only approver-level approvals (not requester submissions)
              const approvedCount = workflowHistory.filter(
                (x: any) =>
                  norm(x.Action) === "approved" ||
                  norm(x.ActionTaken) === "approved",
              ).length;

              const hasMovedForward =
                !isWithRequester &&
                !isResubmitted &&
                workflowHistory.length > 0 &&
                approvedCount > 0;

              const initiatorClass = isWithRequester
                ? "current"
                : hasMovedForward || isResubmitted
                  ? "approved"
                  : "pending";

              // After resubmit, initiator should be green if request is now with approver
              const finalInitiatorClass =
                isResubmitted && !isSentBack ? "approved" : initiatorClass;

              return (
                <div className={`ribbon-step ${finalInitiatorClass}`}>
                  {poData?.EmployeeName || "Initiator"}
                </div>
              );
            })()}

            {approverDetails.map((approver, index) => {
              const norm = (s: string) => (s || "").toLowerCase().trim();

              const lastEntry = workflowHistory[workflowHistory.length - 1];
              const lastAction = norm(
                lastEntry?.ActionTaken || lastEntry?.Action || "",
              );

              const isDraft = poData?.Status === "Saved as Draft";
              const isSentBack = lastAction === "sent back";
              const isWithRequester =
                isDraft ||
                poData?.Status === "Update PO Information" ||
                isSentBack;

              if (isWithRequester) {
                return (
                  <div key={index} className="ribbon-step pending">
                    <div>{approver.Name}</div>
                  </div>
                );
              }

              const approvedCount = workflowHistory.filter(
                (x: any) =>
                  norm(x.Action) === "approved" ||
                  norm(x.ActionTaken) === "approved",
              ).length;

              const isFullyApproved =
                approvedCount >= approverDetails.length &&
                approverDetails.length > 0;

              if (isFullyApproved) {
                return (
                  <div key={index} className="ribbon-step approved">
                    <div>{approver.Name}</div>
                  </div>
                );
              }

              let ribbonClass = "pending";
              if (index < approvedCount) {
                ribbonClass = "approved";
              } else if (index === approvedCount) {
                ribbonClass =
                  lastAction === "rejected" ? "rejected" : "current";
              }

              return (
                <div key={index} className={`ribbon-step ${ribbonClass}`}>
                  <div>{approver.Name}</div>
                </div>
              );
            })}
          </div>

          <div className="form-container">
            <div className="section-heading">Requestor Information</div>

            <div className="info-grid">
              <InfoField
                label="Employee Code"
                value={poData?.EmployeeCode || ""}
              />
              <InfoField
                label="Employee Name"
                value={poData?.EmployeeName || ""}
              />
              <InfoField label="Department" value={poData?.Department || ""} />
              <InfoField
                label="Employee Status"
                value={poData?.EmployeeStatus || ""}
              />
              <InfoField label="Division" value={poData?.Division || ""} />
              <InfoField label="Location" value={poData?.Location || ""} />

              <div className="triple-row">
                <InfoField label="Contact No" value={poData?.ContactNo || ""} />
                <InfoField label="Email" value={poData?.Email || ""} />
                <InfoField
                  label="Request Date"
                  value={poData?.RequestDate || ""}
                />
              </div>

              <div className="triple-row">
                <InfoField label="RM" value={poData?.RM || ""} />
                <InfoField label="HOD" value={poData?.HOD || ""} />
                <div></div>
              </div>
            </div>
          </div>

          <div className="form-container">
            <div className="section-heading black-heading">
              Purchase Order Details Entry
            </div>

            <div className="basic-po-info-grid">
              <InfoField label="PO Number" value={poData?.PONumber || ""} />
              <InfoField
                label="Customer Name"
                value={poData?.CustomerName || ""}
              />
              <InfoField
                label="PO Date"
                value={poData?.PODate ? poData.PODate.split("T")[0] : ""}
              />
              <InfoField label="PO Amount" value={poData?.POAmount || ""} />
              <InfoField label="PO Category" value={extraFields.POCategory} />
              <InfoField
                label="PO Description"
                value={extraFields.PODescription}
              />
              <InfoField label="Vendor Name" value={extraFields.VendorName} />
              <InfoField label="Vendor Code" value={extraFields.VendorCode} />
              <InfoField label="Vendor State" value={extraFields.VendorState} />
              <InfoField
                label="Vendor Address"
                value={extraFields.VendorAddress}
              />
              <InfoField
                label="Payment Terms"
                value={extraFields.PaymentTerms}
              />
              <InfoField
                label="Supply By Date"
                value={extraFields.SupplyByDate}
              />
            </div>

            <div className="attachment-info-row">
              <span className="label">Attachments</span>
              <span className="colon">:</span>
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
                  <span className="value">No Attachments</span>
                )}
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
                  {gridRows.length > 0 ? (
                    gridRows.map((row, index) => (
                      <tr key={index}>
                        <td>{row.ItemName || "-"}</td>
                        <td>{row.ItemCode || "-"}</td>
                        <td>{row.PlantUnit || "-"}</td>
                        <td>{row.DeliveryLocation || "-"}</td>
                        <td>{row.Quantity || "-"}</td>
                        <td>{row.Amount || "-"}</td>
                        <td>{row.ItemAmount || "-"}</td>
                        <td>{row.GST ? `${row.GST}%` : "-"}</td>
                        <td>{row.GSTAmount || "-"}</td>
                        <td>{row.TotalAmount || "-"}</td>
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

            <div className="bottom-btn-wrapper">
              <button
                className="exit-btn"
                onClick={() =>
                  history.push(
                    source === "approver"
                      ? "/ApproverDashboard"
                      : "/UserDashboard",
                  )
                }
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
