import * as React from "react";
import { useHistory, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";
import type { ICustomerPoProps } from "../ICustomerPoProps";
import CustomerPOOps, {
  ICustomerPOItem,
} from "../../services/BAL/CustomerPOMaster";
import SPCRUDOPS from "../../services/DAL/spcrudops";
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

interface IWorkflowHistory {
  CurrentApprover?: string;
  ActionTaken?: string;
  Comment?: string;
  Date?: string;
  ActionBy?: string;
  Action?: string;
  Remarks?: string;
  ActionDate?: string;
  CurrentStatus?: string;
}

interface IApproverDetails {
  Id: number;
  Name: string;
  Role: string;
  Level: number;
  status: string;
}

const ApprovalForm: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();
  const { id } = useParams<IRouteParams>();
  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);
  const spcrudops = SPCRUDOPS();
  const [isLoading, setIsLoading] = React.useState(false);
  const [poData, setPoData] = React.useState<ICustomerPOItem | null>(null);
  const [gridRows, setGridRows] = React.useState<IGridRow[]>([]);
  const [attachments, setAttachments] = React.useState<any[]>([]);
  const [approverRemarks, setApproverRemarks] = React.useState("");
  const [approvalMatrix, setApprovalMatrix] = React.useState<
    IApproverDetails[]
  >([]);
  const [workflowHistory, setWorkflowHistory] = React.useState<
    IWorkflowHistory[]
  >([]);

  const documentLibraryName = "CustomerPODocs";
  const getFolderName = (): string => `PO_${id}`;
  const getFolderServerRelativeUrl = (): string =>
    `${props.currentSPContext.pageContext.web.serverRelativeUrl}/${documentLibraryName}/${getFolderName()}`;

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
        { column: "Id", isAscending: false },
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

        if (data.WorkflowHistory) {
          try {
            const parsedHistory = JSON.parse(data.WorkflowHistory);
            if (Array.isArray(parsedHistory)) {
              setWorkflowHistory(parsedHistory);
            }
          } catch (error) {
            console.log("Workflow History Parse Error", error);
            setWorkflowHistory([]);
          }
        }

        await buildRibbonFromPOData(data);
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

  const buildRibbonFromPOData = async (
    data: ICustomerPOItem,
  ): Promise<void> => {
    let savedStatuses: Record<string, string> = {};
    if (data.ApprovalMatrix) {
      try {
        const parsed: IApproverDetails[] = JSON.parse(data.ApprovalMatrix);
        if (Array.isArray(parsed) && parsed.length > 0) {
          parsed.forEach((a) => {
            savedStatuses[a.Name?.trim().toLowerCase()] = a.status;
          });
        }
      } catch (e) {
        console.log("ApprovalMatrix parse error", e);
      }
    }

    try {
      const sp = await spcrudops;
      const baseApprovers: IApproverDetails[] = [];

      if (data.RM) {
        const rmName = data.RM.trim();
        const rmData = await sp.getData(
          "EmployeeMaster",
          "ReportingManager/Id,ReportingManager/Title",
          "ReportingManager",
          `Employee/Title eq '${data.EmployeeName?.replace(/'/g, "''")}'`,
          { column: "Id", isAscending: true },
          props,
        );
        baseApprovers.push({
          Id: rmData?.[0]?.ReportingManager?.Id || 0,
          Name: rmName,
          Role: "RM",
          Level: 1,
          status: savedStatuses[rmName.toLowerCase()] ?? "Pending",
        });
      }

      if (data.HOD) {
        const hodName = data.HOD.trim();
        const hodData = await sp.getData(
          "EmployeeMaster",
          "HOD/Id,HOD/Title",
          "HOD",
          `Employee/Title eq '${data.EmployeeName?.replace(/'/g, "''")}'`,
          { column: "Id", isAscending: true },
          props,
        );
        baseApprovers.push({
          Id: hodData?.[0]?.HOD?.Id || 0,
          Name: hodName,
          Role: "HOD",
          Level: 2,
          status: savedStatuses[hodName.toLowerCase()] ?? "",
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

      const matrixApprovers: IApproverDetails[] = matrixData.map(
        (item: any, index: number) => {
          const name: string = item.Approver?.Title?.trim() ?? "";
          return {
            Id: item.Approver?.Id,
            Name: name,
            Role: item.Role,
            Level: baseApprovers.length + index + 1,
            status: savedStatuses[name.toLowerCase()] ?? "",
          };
        },
      );

      const fullFlow = [...baseApprovers, ...matrixApprovers];

      if (Object.keys(savedStatuses).length === 0 && fullFlow.length > 0) {
        fullFlow[0].status = "Pending";
      }

      setApprovalMatrix(fullFlow);
    } catch (error) {
      console.error("Error building ribbon:", error);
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

  const buildWorkflowHistory = (action: string, remarks: string): string => {
    let existingHistory: any[] = [];
    try {
      existingHistory = poData?.WorkflowHistory
        ? JSON.parse(poData.WorkflowHistory)
        : [];
    } catch {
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

  const getCurrentApproverLevel = (): number => {
    const userName = props.userDisplayName?.trim().toLowerCase();
    return approvalMatrix.findIndex(
      (a) => a.Name?.trim().toLowerCase() === userName,
    );
  };

  const getNextApproverAndStatus = (): {
    nextApproverId: number | null;
    isFinalApprover: boolean;
    updatedMatrix: IApproverDetails[];
  } => {
    const currentIdx = getCurrentApproverLevel();
    const updatedMatrix: IApproverDetails[] = approvalMatrix.map((a, i) => {
      if (i === currentIdx) return { ...a, status: "Approved" };
      return { ...a };
    });

    const nextIdx = currentIdx + 1;
    const isFinalApprover = nextIdx >= approvalMatrix.length;

    if (!isFinalApprover && approvalMatrix[nextIdx]) {
      updatedMatrix[nextIdx] = { ...updatedMatrix[nextIdx], status: "Pending" };
      const rawId = approvalMatrix[nextIdx].Id;
      const nextApproverId = rawId && rawId > 0 ? rawId : null;
      return { nextApproverId, isFinalApprover: false, updatedMatrix };
    }

    return { nextApproverId: null, isFinalApprover: true, updatedMatrix };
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
        | "Pending for Approval" = "Pending for Approval";

      let currentApproverId: number | null = null;
      let updatedMatrixJson: string = poData?.ApprovalMatrix || "";

      if (action === "Approved") {
        const { nextApproverId, isFinalApprover, updatedMatrix } =
          getNextApproverAndStatus();
        updatedMatrixJson = JSON.stringify(updatedMatrix);
        if (isFinalApprover) {
          updatedStatus = "Approved";
          currentApproverId = null;
        } else {
          updatedStatus = "Pending for Approval";
          currentApproverId = nextApproverId;
        }
      }

      if (action === "Rejected") {
        updatedStatus = "Rejected";
        currentApproverId = null;
        const currentIdx = getCurrentApproverLevel();
        if (currentIdx >= 0) {
          const updated = approvalMatrix.map((a, i) =>
            i === currentIdx ? { ...a, status: "Rejected" } : a,
          );
          updatedMatrixJson = JSON.stringify(updated);
        }
      }

      if (action === "Sent Back") {
        updatedStatus = "Sent Back";
        currentApproverId =
          approvalMatrix.length > 0 ? approvalMatrix[0].Id : null;
        updatedMatrixJson = "";
      }

      await customerPOOps.updateCustomerPO(
        Number(id),
        {
          Status: updatedStatus,
          CurrentApproverId: currentApproverId,
          ApproverRemarks: approverRemarks,
          WorkflowHistory: buildWorkflowHistory(action, approverRemarks),
          ApprovalMatrix: updatedMatrixJson,
        },
        props,
      );

      Swal.fire({
        title: "Success",
        text:
          action === "Approved"
            ? updatedStatus === "Approved"
              ? "PO details approved successfully"
              : "Request approved successfully"
            : action === "Rejected"
              ? "Request rejected successfully"
              : "Request sent back successfully",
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
    <section className="approval-po-wrapper">
      {isLoading && (
        <div className="black-loader-overlay">
          <div className="black-spinner"></div>
        </div>
      )}

      <div className="approval-po-main">
        <div className="approval-po-header">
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

        <div className="approval-po-body">
          <div className="page-header">
            <h2 className="page-title">Approval Form</h2>
          </div>

          <div className="approval-ribbon">
            {(() => {
              const norm = (s: string) => (s || "").toLowerCase().trim();

              const lastEntry = workflowHistory[workflowHistory.length - 1];
              const lastAction = norm(
                lastEntry?.Action || lastEntry?.ActionTaken || "",
              );

              const isSentBack = lastAction === "sent back";
              const isSubmitted = lastAction === "submitted";

              const approvedCount = workflowHistory.filter(
                (x: any) =>
                  norm(x.Action) === "approved" ||
                  norm(x.ActionTaken) === "approved",
              ).length;

              const hasMovedForward = !isSentBack && approvedCount > 0;

              let initiatorClass = "pending";
              if (isSentBack) {
                initiatorClass = "current";
              } else if (isSubmitted || hasMovedForward) {
                initiatorClass = "approved";
              } else {
                initiatorClass = "current";
              }

              return (
                <div className={`ribbon-step ${initiatorClass}`}>
                  {poData?.EmployeeName || "Initiator"}
                </div>
              );
            })()}

            {approvalMatrix.map((approver, index) => {
              const norm = (s: string) => (s || "").toLowerCase().trim();

              const lastEntry = workflowHistory[workflowHistory.length - 1];
              const lastAction = norm(
                lastEntry?.Action || lastEntry?.ActionTaken || "",
              );

              const isSentBack = lastAction === "sent back";

              if (isSentBack) {
                return (
                  <div key={index} className="ribbon-step pending">
                    <div>{approver.Name}</div>
                    <small>{approver.Role}</small>
                  </div>
                );
              }

              const approvedCount = workflowHistory.filter(
                (x: any) =>
                  norm(x.Action) === "approved" ||
                  norm(x.ActionTaken) === "approved",
              ).length;

              const isFullyApproved =
                approvedCount >= approvalMatrix.length &&
                approvalMatrix.length > 0;

              if (isFullyApproved) {
                return (
                  <div key={index} className="ribbon-step approved">
                    <div>{approver.Name}</div>
                    <small>{approver.Role}</small>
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
                  <small>{approver.Role}</small>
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
              <InfoField label="PO Date" value={poData?.PODate || ""} />
              <InfoField label="PO Amount" value={poData?.POAmount || ""} />
              <InfoField label="PO Category" value={poData?.POCategory || ""} />
              <InfoField
                label="PO Description"
                value={poData?.PODescription || ""}
              />
              <InfoField label="Vendor Name" value={poData?.VendorName || ""} />
              <InfoField label="Vendor Code" value={poData?.VendorCode || ""} />
              <InfoField
                label="Vendor State"
                value={poData?.VendorState || ""}
              />
              <InfoField
                label="Vendor Address"
                value={poData?.VendorAddress || ""}
              />
              <InfoField
                label="Payment Terms"
                value={poData?.PaymentTerms || ""}
              />
              <InfoField
                label="Supply By Date"
                value={poData?.SupplyByDate || ""}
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
                    gridRows.map((row) => (
                      <tr key={row.id}>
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

            <div className="remarks-section">
              {/* <div className="remarks-field">
                <label>Requester Remarks</label>
                <textarea value={poData?.RequesterRemarks || ""} disabled />
              </div> */}

              <div className="remarks-field">
                <label>Approver Remarks</label>
                <textarea
                  value={approverRemarks}
                  onChange={(e) => setApproverRemarks(e.target.value)}
                  placeholder="Enter Approver Remarks"
                />
              </div>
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
                className="exit-btn2"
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
