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
      getEmployeeDetails();
    }
  }, [id]);

  // ================= BUILD APPROVAL FLOW =================

  const buildApprovalFlow = async (data: any) => {
    try {
      const sp = await SPCRUDOPS();

      const baseApprovers: IApproverDetails[] = [];

      // RM
      if (data.RMId || data.ReportingManagerId) {
        baseApprovers.push({
          Id: data.RMId || data.ReportingManagerId,
          Name: data.RM || data.ReportingManager || "",
          Role: "RM",
          Level: 1,
          status: "Pending",
        });
      }

      // HOD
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

      const matrixApprovers = matrixData.map(
        (item: any, index: number) => ({
          Id: item.Approver?.Id,
          Name: item.Approver?.Title,
          Role: item.Role,
          Level: baseApprovers.length + index + 1,
          status: "",
        }),
      );

      const fullFlow = [...baseApprovers, ...matrixApprovers];

      if (fullFlow.length > 0) {
        fullFlow[0].status = "Pending";
      }

      console.log("VIEW FLOW", fullFlow);

      setApproverDetails(fullFlow);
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

      // Update PO Data RM/HOD fields
      setPoData((prev: any) => ({
        ...prev,
        RM: emp.ReportingManager || "",
        HOD: emp.HOD || "",
        RMId: emp.ReportingManagerId || null,
        HODId: emp.HODId || null,
      }));

      // Build Approval Flow
      buildApprovalFlow({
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
        {
          column: "Id",
          isAscending: false,
        },
        props,
      );

      if (response.length > 0) {
        const data = response[0];

        setPoData(data);

        // BUILD APPROVAL FLOW
        // await buildApprovalFlow(data);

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

            if (Array.isArray(parsedRows)) {
              setGridRows(parsedRows);
            }
          } catch (error) {
            console.log("Parse Error", error);
          }
        }
      }
    } catch (error) {
      console.log("Fetch Error", error);
    } finally {
      setIsLoading(false);
    }
  };

  // ================= ATTACHMENTS =================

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
            <h2 className="page-title">View PO Request</h2>
          </div>

          {/* APPROVAL RIBBON */}

          <div className="approval-ribbon">
            <div className="ribbon-step initiator">
              {poData?.EmployeeName || "Initiator"}
            </div>

            {approverDetails.map((approver, index) => (
              <div
                key={index}
                className={`ribbon-step approver ${
                  approver.status === "Pending" ? "active" : ""
                }`}
              >
                <div>{approver.Name}</div>

                <small>{approver.Role}</small>
              </div>
            ))}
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

              <ReadOnlyField
                label="Division"
                value={poData?.Division || ""}
              />

              <ReadOnlyField
                label="Location"
                value={poData?.Location || ""}
              />

              <ReadOnlyField
                label="Contact No"
                value={poData?.ContactNo || ""}
              />

              <ReadOnlyField
                label="Request Date"
                value={poData?.RequestDate || ""}
              />

              <ReadOnlyField
                label="Email"
                value={poData?.Email || ""}
              />

              <ReadOnlyField label="RM" value={poData?.RM || ""} />

              <ReadOnlyField label="HOD" value={poData?.HOD || ""} />
            </div>
          </div>

          <div className="form-container">
            <div className="section-heading black-heading">
              Purchase Order Details Entry
            </div>

            <div className="basic-po-grid">
              <ReadOnlyField
                label="PO Number"
                value={poData?.PONumber || ""}
              />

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

              <ReadOnlyField
                label="PO Amount"
                value={poData?.POAmount || ""}
              />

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

                <input
                  type="date"
                  value={extraFields.SupplyByDate}
                  disabled
                />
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
                        <input value={row.ItemName} disabled />
                      </td>

                      <td>
                        <input value={row.ItemCode} disabled />
                      </td>

                      <td>
                        <input value={row.PlantUnit} disabled />
                      </td>

                      <td>
                        <input value={row.DeliveryLocation} disabled />
                      </td>

                      <td>
                        <input value={row.Quantity} disabled />
                      </td>

                      <td>
                        <input value={row.Amount} disabled />
                      </td>

                      <td>
                        <input value={row.ItemAmount} disabled />
                      </td>

                      <td>
                        <input value={`${row.GST}%`} disabled />
                      </td>

                      <td>
                        <input value={row.GSTAmount} disabled />
                      </td>

                      <td>
                        <input value={row.TotalAmount} disabled />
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
                  value={extraFields.RequesterRemarks}
                  disabled
                />
              </div>
            </div>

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
