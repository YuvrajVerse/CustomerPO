import * as React from "react";
import { faPlus, faTimes } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useHistory, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";
import type { ICustomerPoProps } from "../ICustomerPoProps";
import CustomerPOOps, {
  ICustomerPOItem,
} from "../../services/BAL/CustomerPOMaster";
import VendorMasterOps, {
  IVendorMasterItem,
} from "../../services/BAL/VendorMaster";
import SPCRUDOPS from "../../services/DAL/spcrudops";
import EmployeeMasterOps from "../../services/BAL/EmployeeMaster";
import "../Pages/CSS/EditPoRequest.scss";

interface IRouteParams {
  id: string;
}

interface IApproverDetails {
  Id: number;
  Name: string;
  Role: string;
  Level: number;
  status: string;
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

const EditPoRequest: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();
  const { id } = useParams<IRouteParams>();

  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);
  const employeeMasterOps = React.useMemo(() => EmployeeMasterOps(), []);
  const vendorMasterOps = React.useMemo(() => VendorMasterOps(), []);
  const [isLoading, setIsLoading] = React.useState(false);
  const [poData, setPoData] = React.useState<ICustomerPOItem | null>(null);
  const [vendorList, setVendorList] = React.useState<IVendorMasterItem[]>([]);
  const [attachments, setAttachments] = React.useState<any[]>([]);
  const [selectedFiles, setSelectedFiles] = React.useState<File[]>([]);
  const [approvers, setApprovers] = React.useState<number[]>([]);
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

  const [gridRows, setGridRows] = React.useState<IGridRow[]>([
    {
      id: 1,
      ItemName: "",
      ItemCode: "",
      PlantUnit: "",
      DeliveryLocation: "",
      Quantity: "",
      Amount: "",
      ItemAmount: "",
      GST: "18",
      GSTAmount: "",
      TotalAmount: "",
    },
  ]);

  const documentLibraryName = "CustomerPODocs";

  const getFolderName = (): string => `PO_${id}`;

  const getFolderServerRelativeUrl = (): string =>
    `${props.currentSPContext.pageContext.web.serverRelativeUrl}/${documentLibraryName}/${getFolderName()}`;

  React.useEffect(() => {
    if (id) {
      initPage();
    }
  }, [id]);

  const initPage = async (): Promise<void> => {
    await getPOData();
    await getEmployeeDetails();
    getVendorData();
    getAttachmentsFromLibrary();
  };

  const getVendorData = async (): Promise<void> => {
    try {
      const response = await vendorMasterOps.getVendorMasterData(
        `Status eq 'Active'`,
        { column: "VendorName", isAscending: true },
        props,
      );
      setVendorList(response);
    } catch (error) {
      console.log("Vendor Fetch Error", error);
    }
  };

  const buildApprovalFlow = async (data: any): Promise<void> => {
    try {
      const sp = await SPCRUDOPS();
      const baseApprovers: IApproverDetails[] = [];

      if (data.RMId || data.ReportingManagerId) {
        baseApprovers.push({
          Id: data.RMId || data.ReportingManagerId,
          Name: data.RM || data.ReportingManager || "",
          Role: "RM",
          Level: 1,
          status: "Pending",
        });
      }

      if (data.HODId) {
        baseApprovers.push({
          Id: data.HODId,
          Name: data.HOD || "",
          Role: "HOD",
          Level: 2,
          status: "",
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
        status: "",
      }));

      const fullFlow = [...baseApprovers, ...matrixApprovers];

      if (fullFlow.length > 0) {
        fullFlow[0].status = "Pending";
      }

      console.log("FULL FLOW", fullFlow);
      setApproverDetails(fullFlow);
      setApprovers(fullFlow.map((a) => a.Id));
    } catch (error) {
      console.log("Approval Flow Error", error);
    }
  };

  const getEmployeeDetails = async (): Promise<void> => {
    try {
      const response = await employeeMasterOps.getEmployeeMasterData(
        `Employee/EMail eq '${props.userEmail}'`,
        "",
        props,
      );

      if (response.length > 0) {
        const emp = response[0];

        await buildApprovalFlow({
          RMId: emp.ReportingManagerId,
          HODId: emp.HODId,
          RM: emp.ReportingManager,
          HOD: emp.HOD,
        });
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
        setPoData(data);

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
            if (Array.isArray(parsedRows) && parsedRows.length > 0) {
              const updatedRows = parsedRows.map(
                (row: IGridRow, index: number) => ({
                  ...row,
                  id: row.id || index + 1,
                  GST: row.GST || "18",
                }),
              );
              setGridRows(updatedRows);
            }
          } catch (error) {
            console.log("Parse Error", error);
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

  const ensureFolderExists = async (): Promise<void> => {
    try {
      const spCrudOps = await SPCRUDOPS();
      await spCrudOps.createFolder(documentLibraryName, getFolderName(), props);
    } catch (error) {
      console.log("Folder already exists", error);
    }
  };

  const uploadFilesToLibrary = async (): Promise<void> => {
    try {
      if (selectedFiles.length === 0) return;
      const spCrudOps = await SPCRUDOPS();
      await ensureFolderExists();
      for (const file of selectedFiles) {
        await spCrudOps.uploadFile(getFolderServerRelativeUrl(), file, props);
      }
      await getAttachmentsFromLibrary();
      setSelectedFiles([]);
    } catch (error) {
      console.log("Upload Error", error);
      throw error;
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

  const handleExtraFieldChange = (
    e:
      | React.ChangeEvent<HTMLInputElement>
      | React.ChangeEvent<HTMLTextAreaElement>
      | React.ChangeEvent<HTMLSelectElement>,
  ): void => {
    const { name, value } = e.target;
    setExtraFields((prev) => ({ ...prev, [name]: value }));
  };

  const handleVendorChange = (
    e: React.ChangeEvent<HTMLSelectElement>,
  ): void => {
    const vendorName = e.target.value;
    const selectedVendor = vendorList.find(
      (vendor) => vendor.VendorName === vendorName,
    );
    setExtraFields((prev) => ({
      ...prev,
      VendorName: vendorName,
      VendorCode: selectedVendor?.VendorCode || "",
      VendorAddress: selectedVendor?.Address || "",
    }));
  };

  const handleAttachmentChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ): void => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const handleGridChange = (
    rowId: number,
    field: keyof IGridRow,
    value: string,
  ): void => {
    setGridRows((prev) => {
      const updatedRows = prev.map((row) => {
        if (row.id !== rowId) return row;
        const updatedRow = { ...row, [field]: value };
        const quantity = parseFloat(updatedRow.Quantity || "0");
        const amount = parseFloat(updatedRow.Amount || "0");
        const itemAmount = quantity * amount;
        const gstPercent = parseFloat(updatedRow.GST || "0");
        const gstAmount = (itemAmount * gstPercent) / 100;
        const totalAmount = itemAmount + gstAmount;
        updatedRow.ItemAmount = itemAmount ? itemAmount.toFixed(2) : "";
        updatedRow.GSTAmount = gstAmount ? gstAmount.toFixed(2) : "";
        updatedRow.TotalAmount = totalAmount ? totalAmount.toFixed(2) : "";
        return updatedRow;
      });

      const poAmount = parseFloat(String(poData?.POAmount ?? "0"));
      if (poAmount > 0) {
        const runningTotal = updatedRows.reduce(
          (sum, row) => sum + parseFloat(row.ItemAmount || "0"),
          0,
        );
        if (runningTotal > poAmount) {
          Swal.fire({
            title: "Limit Exceeded",
            text: `Total item amount (₹${runningTotal.toFixed(2)}) cannot exceed PO Amount (₹${poAmount.toFixed(2)}).`,
            icon: "warning",
          });
          return prev;
        }
      }

      return updatedRows;
    });
  };

  const addRow = (): void => {
    const poAmount = parseFloat(String(poData?.POAmount ?? "0"));
    if (poAmount > 0) {
      const currentTotal = gridRows.reduce(
        (sum, row) => sum + parseFloat(row.ItemAmount || "0"),
        0,
      );
      if (currentTotal >= poAmount) {
        Swal.fire({
          title: "Limit Reached",
          text: `Total item amount has already reached the PO Amount (₹${poAmount.toFixed(2)}). You cannot add more rows.`,
          icon: "warning",
        });
        return;
      }
    }

    setGridRows((prev) => [
      ...prev,
      {
        id: Date.now(),
        ItemName: "",
        ItemCode: "",
        PlantUnit: "",
        DeliveryLocation: "",
        Quantity: "",
        Amount: "",
        ItemAmount: "",
        GST: "18",
        GSTAmount: "",
        TotalAmount: "",
      },
    ]);
  };

  const deleteRow = (id: number): void => {
    if (gridRows.length === 1) {
      Swal.fire({
        title: "Warning",
        text: "At least one row required",
        icon: "warning",
      });
      return;
    }
    setGridRows((prev) => prev.filter((row) => row.id !== id));
  };

  const validateGridRows = (): boolean => {
    for (let i = 0; i < gridRows.length; i++) {
      const row = gridRows[i];
      if (
        !row.ItemName ||
        !row.ItemCode ||
        !row.PlantUnit ||
        !row.DeliveryLocation ||
        !row.Quantity ||
        !row.Amount
      ) {
        Swal.fire({
          title: "Validation",
          text: `Please fill all required fields in row ${i + 1}`,
          icon: "warning",
        });
        return false;
      }
    }
    return true;
  };

  const validateForm = (): boolean => {
    if (!extraFields.POCategory) {
      Swal.fire("Validation", "PO Category required", "warning");
      return false;
    }
    if (!extraFields.PODescription) {
      Swal.fire("Validation", "PO Description required", "warning");
      return false;
    }
    if (!extraFields.VendorName) {
      Swal.fire("Validation", "Vendor Name required", "warning");
      return false;
    }
    if (!extraFields.VendorState) {
      Swal.fire("Validation", "Vendor State required", "warning");
      return false;
    }
    if (!extraFields.PaymentTerms) {
      Swal.fire("Validation", "Payment Terms required", "warning");
      return false;
    }
    if (!extraFields.SupplyByDate) {
      Swal.fire("Validation", "Supply By Date required", "warning");
      return false;
    }
    if (!validateGridRows()) return false;
    return true;
  };

  const buildWorkflowHistory = (status: string): string => {
    const actionTaken =
      status === "Pending for Approval" ? "Submitted" : status;

    const newEntry = {
      CurrentApprover: props.userDisplayName,
      ActionTaken: actionTaken,
      Comment: extraFields.RequesterRemarks || "",
      Date: new Date().toISOString(),
      CurrentStatus: status,
    };

    const existingHistory = Array.isArray(workflowHistory)
      ? workflowHistory
      : [];
    const updatedHistory = [...existingHistory, newEntry];

    return JSON.stringify(updatedHistory);
  };

  const getPayload = (status: string) => {
    const currentApprover = approvers.length > 0 ? approvers[0] : null;
    return {
      POCategory: extraFields.POCategory,
      PODescription: extraFields.PODescription,
      VendorCode: extraFields.VendorCode,
      VendorName: extraFields.VendorName,
      VendorState: extraFields.VendorState,
      VendorAddress: extraFields.VendorAddress,
      PaymentTerms: extraFields.PaymentTerms,
      SupplyByDate: extraFields.SupplyByDate || null,
      RequesterRemarks: extraFields.RequesterRemarks,
      Status: status,
      ItemDetails: JSON.stringify(gridRows),
      WorkflowHistory: buildWorkflowHistory(status),
      ApprovalMatrix: JSON.stringify(approverDetails),
      CurrentApproverId:
        status === "Pending for Approval" ? currentApprover : null,
    };
  };

  const handleSave = async (
    status: "Saved as Draft" | "Pending for Approval",
  ): Promise<void> => {
    try {
      if (status === "Pending for Approval" && !validateForm()) return;
      setIsLoading(true);
      const payload = getPayload(status);
      await customerPOOps.updateCustomerPO(Number(id), payload, props);
      if (selectedFiles.length > 0) {
        await uploadFilesToLibrary();
      }
      Swal.fire({
        title: "Success",
        text:
          status === "Saved as Draft"
            ? "Draft Saved Successfully"
            : "PO Submitted Successfully",
        icon: "success",
      });
      history.push("/UserDashboard");
    } catch (error) {
      console.log("Save Error", error);
      Swal.fire({
        title: "Error",
        text: "Something went wrong",
        icon: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const ReadOnlyField: React.FC<{ label: string; value: string | number }> = ({
    label,
    value,
  }) => (
    <div className="requestor-field">
      <label>{label}</label>
      <input type="text" value={value || ""} disabled />
    </div>
  );

  const InfoField: React.FC<{ label: string; value: string | number }> = ({
    label,
    value,
  }) => (
    <div className="info-field">
      <div className="info-row">
        <span className="label">{label}</span>
        <span className="colon">:</span>
        <span className="value">{value || "-"}</span>
      </div>
    </div>
  );

  return (
    <section className="edit-po-wrapper">
      {isLoading && (
        <div className="black-loader-overlay">
          <div className="black-spinner"></div>
        </div>
      )}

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
            <h2 className="page-title">Edit PO Request</h2>
          </div>

          <div className="approval-ribbon">
            {(() => {
              const isSentBack = workflowHistory.some(
                (x: any) =>
                  x.Action === "Sent Back" || x.ActionTaken === "Sent Back",
              );
              const isWithRequester =
                poData?.Status === "Update PO Information" || isSentBack;
              const hasMovedForward =
                !isWithRequester && workflowHistory.length > 0;

              const initiatorClass = isWithRequester
                ? "current"
                : hasMovedForward
                  ? "approved"
                  : "pending";

              return (
                <div className={`ribbon-step ${initiatorClass}`}>
                  {poData?.EmployeeName || "Initiator"}
                </div>
              );
            })()}

            {approverDetails.map((approver, index) => {
              const isSentBack = workflowHistory.some(
                (x: any) =>
                  x.Action === "Sent Back" || x.ActionTaken === "Sent Back",
              );

              // If request is still with requester, all approvers stay pending
              const isWithRequester =
                poData?.Status === "Update PO Information" || isSentBack;

              if (isWithRequester) {
                return (
                  <div key={index} className="ribbon-step pending">
                    <div>{approver.Name}</div>
                    <small>{approver.Role}</small>
                  </div>
                );
              }

              const approverHistory = workflowHistory.find(
                (x: any) =>
                  (x.ActionBy || x.CurrentApprover || "")
                    .toLowerCase()
                    .trim() === approver.Name.toLowerCase().trim(),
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
                ribbonClass = "approved";
              } else if (
                poData?.CurrentApprover &&
                poData.CurrentApprover.toLowerCase().trim() ===
                  approver.Name.toLowerCase().trim()
              ) {
                ribbonClass = "current";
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
                <InfoField
                  label="Contact No."
                  value={poData?.ContactNo || ""}
                />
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
                <label>PO Category *</label>
                <select
                  name="POCategory"
                  value={extraFields.POCategory}
                  onChange={handleExtraFieldChange}
                >
                  <option value="">Select</option>
                  <option value="Standard">Standard</option>
                  <option value="Blanket">Blanket</option>
                  <option value="Contract">Contract</option>
                  <option value="Planned">Planned</option>
                </select>
              </div>

              <div className="requestor-field">
                <label>PO Description</label>
                <input
                  type="text"
                  name="PODescription"
                  value={extraFields.PODescription}
                  onChange={handleExtraFieldChange}
                  placeholder="Enter PO Description"
                />
              </div>

              <div className="requestor-field">
                <label>Vendor Name *</label>
                <select
                  name="VendorName"
                  value={extraFields.VendorName}
                  onChange={handleVendorChange}
                >
                  <option value="">Select Vendor</option>
                  {vendorList.map((vendor) => (
                    <option key={vendor.Id} value={vendor.VendorName}>
                      {vendor.VendorName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="requestor-field">
                <label>Vendor Code</label>
                <input type="text" value={extraFields.VendorCode} readOnly />
              </div>

              <div className="requestor-field">
                <label>Vendor State *</label>
                <input
                  type="text"
                  name="VendorState"
                  value={extraFields.VendorState}
                  onChange={handleExtraFieldChange}
                />
              </div>

              <div className="requestor-field">
                <label>Vendor Address</label>
                <input type="text" value={extraFields.VendorAddress} readOnly />
              </div>

              <div className="requestor-field">
                <label>Payment Terms *</label>
                <input
                  type="text"
                  name="PaymentTerms"
                  value={extraFields.PaymentTerms}
                  onChange={handleExtraFieldChange}
                  placeholder="Enter Payment Terms"
                />
              </div>

              <div className="requestor-field">
                <label>Supply By Date *</label>
                <input
                  type="date"
                  name="SupplyByDate"
                  value={extraFields.SupplyByDate}
                  onChange={handleExtraFieldChange}
                />
              </div>

              <div className="requestor-field col-span-2">
                <label>Add Attachment</label>
                <input type="file" multiple onChange={handleAttachmentChange} />
                {selectedFiles.length > 0 && (
                  <div className="selected-files">
                    {selectedFiles.map((file, index) => (
                      <div key={index}>{file.name}</div>
                    ))}
                  </div>
                )}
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
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {gridRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <input
                          value={row.ItemName}
                          onChange={(e) =>
                            handleGridChange(row.id, "ItemName", e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={row.ItemCode}
                          onChange={(e) =>
                            handleGridChange(row.id, "ItemCode", e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={row.PlantUnit}
                          onChange={(e) =>
                            handleGridChange(
                              row.id,
                              "PlantUnit",
                              e.target.value,
                            )
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={row.DeliveryLocation}
                          onChange={(e) =>
                            handleGridChange(
                              row.id,
                              "DeliveryLocation",
                              e.target.value,
                            )
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={row.Quantity}
                          onChange={(e) =>
                            handleGridChange(row.id, "Quantity", e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={row.Amount}
                          onChange={(e) =>
                            handleGridChange(row.id, "Amount", e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input value={row.ItemAmount} readOnly />
                      </td>
                      <td>
                        <select
                          value={row.GST}
                          onChange={(e) =>
                            handleGridChange(row.id, "GST", e.target.value)
                          }
                        >
                          <option value="18">GST 18%</option>
                        </select>
                      </td>
                      <td>
                        <input value={row.GSTAmount} readOnly />
                      </td>
                      <td>
                        <input value={row.TotalAmount} readOnly />
                      </td>
                      <td className="action-cell">
                        <button
                          type="button"
                          className="icon-btn add-btn"
                          onClick={addRow}
                        >
                          <FontAwesomeIcon icon={faPlus} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn delete-btn"
                          onClick={() => deleteRow(row.id)}
                        >
                          <FontAwesomeIcon icon={faTimes} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="remarks-section">
              <div className="requestor-field remarks-field">
                <label>Requester Remarks</label>
                <textarea
                  name="RequesterRemarks"
                  value={extraFields.RequesterRemarks}
                  onChange={handleExtraFieldChange}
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
                className="draft-btn"
                disabled={isLoading}
                onClick={() => handleSave("Saved as Draft")}
              >
                Save as Draft
              </button>

              <button
                className="submit-btn-new"
                disabled={isLoading}
                onClick={() => handleSave("Pending for Approval")}
              >
                Submit
              </button>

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

export default EditPoRequest;
