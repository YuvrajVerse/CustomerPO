import * as React from "react";

import { faBars, faPlus, faTimes } from "@fortawesome/free-solid-svg-icons";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useHistory, useParams } from "react-router-dom";

import Swal from "sweetalert2";

import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";

import type { ICustomerPoProps } from "../ICustomerPoProps";

import CustomerPOOps, {
  ICustomerPOItem,
} from "../../services/BAL/CustomerPOMaster";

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

const EditPoRequest: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();

  const { id } = useParams<IRouteParams>();

  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);

  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  const [isLoading, setIsLoading] = React.useState(false);

  const [poData, setPoData] = React.useState<ICustomerPOItem | null>(null);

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

  React.useEffect(() => {
    if (id) {
      getPOData();
    }
  }, [id]);

  // FETCH DATA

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

      console.log("Response :", response);

      if (response.length > 0) {
        const data = response[0];

        setPoData(data);

        // PREFILL EDITABLE FIELDS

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

        // PREFILL GRID DATA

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
            console.log("ItemDetails parse error", error);
          }
        }
      } else {
        Swal.fire({
          title: "No Data Found",

          text: "No PO Request found for this Request ID.",

          icon: "warning",
        });
      }
    } catch (error) {
      console.error("Fetch Error :", error);

      Swal.fire({
        title: "Error",

        text: "Failed to fetch PO details.",

        icon: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // SIDEBAR

  const toggleSidebar = (): void => {
    setIsSidebarOpen((prev) => !prev);
  };

  // EXTRA FIELD CHANGE

  const handleExtraFieldChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ): void => {
    const { name, value } = e.target;

    setExtraFields((prev) => ({
      ...prev,

      [name]: value,
    }));
  };

  // GRID CHANGE WITH AUTO CALCULATION

  const handleGridChange = (
    rowId: number,
    field: keyof IGridRow,
    value: string,
  ): void => {
    setGridRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;

        const updatedRow = {
          ...row,

          [field]: value,
        };

        const quantity = parseFloat(updatedRow.Quantity || "0");

        const amount = parseFloat(updatedRow.Amount || "0");

        // ITEM AMOUNT

        const itemAmount = quantity * amount;

        // GST %

        const gstPercent = parseFloat(updatedRow.GST || "0");

        // GST AMOUNT

        const gstAmount = (itemAmount * gstPercent) / 100;

        // TOTAL AMOUNT

        const totalAmount = itemAmount + gstAmount;

        updatedRow.ItemAmount = itemAmount ? itemAmount.toFixed(2) : "";

        updatedRow.GSTAmount = gstAmount ? gstAmount.toFixed(2) : "";

        updatedRow.TotalAmount = totalAmount ? totalAmount.toFixed(2) : "";

        return updatedRow;
      }),
    );
  };

  // ADD ROW

  const addRow = (): void => {
    const newRow: IGridRow = {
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
    };

    setGridRows((prev) => [...prev, newRow]);
  };

  // DELETE ROW

  const deleteRow = (id: number): void => {
    if (gridRows.length === 1) {
      Swal.fire({
        title: "Warning",

        text: "At least one row is required.",

        icon: "warning",
      });

      return;
    }

    setGridRows((prev) => prev.filter((row) => row.id !== id));
  };

  // SAVE / SUBMIT JSON PAYLOAD

  const getPayload = () => {
    return {
      POCategory: extraFields.POCategory,

      PODescription: extraFields.PODescription,

      VendorCode: extraFields.VendorCode,

      VendorName: extraFields.VendorName,

      VendorState: extraFields.VendorState,

      VendorAddress: extraFields.VendorAddress,

      PaymentTerms: extraFields.PaymentTerms,

      SupplyByDate: extraFields.SupplyByDate,

      RequesterRemarks: extraFields.RequesterRemarks,

      // STORE GRID AS JSON

      ItemDetails: JSON.stringify(gridRows),
    };
  };

  // READ ONLY FIELD

  const ReadOnlyField: React.FC<{
    label: string;

    value: string | number;
  }> = ({ label, value }) => (
    <div className="requestor-field">
      <label>{label}</label>

      <input
        type="text"
        value={isLoading ? "Loading..." : value || ""}
        disabled
      />
    </div>
  );

  return (
    <section className="po-wrapper">
      {/* SIDEBAR */}

      <div className={`po-sidebar ${isSidebarOpen ? "open" : "close"}`}>
        <div className="menu-icon" onClick={toggleSidebar}>
          <FontAwesomeIcon icon={faBars} />
        </div>
      </div>

      {/* MAIN */}

      <div className="po-main">
        {/* HEADER */}

        <div className="po-header">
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

        <div className="po-body">
          <div className="page-header">
            <h2 className="page-title">Edit PO Request</h2>
          </div>

          {/* REQUESTOR INFORMATION */}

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
                label="Contact No."
                value={poData?.ContactNo || ""}
              />

              <ReadOnlyField
                label="Request Date"
                value={poData?.RequestDate || ""}
              />

              <div className="requestor-field col-span-2">
                <label>Email</label>

                <input
                  type="text"
                  value={isLoading ? "Loading..." : poData?.Email || ""}
                  disabled
                />
              </div>

              <ReadOnlyField label="RM" value={poData?.RM || ""} />

              <ReadOnlyField label="HOD" value={poData?.HOD || ""} />
            </div>
          </div>

          {/* PURCHASE ORDER DETAILS */}

          <div className="form-container second-form">
            <div className="section-heading black-heading">
              Purchase Order Details Entry
            </div>

            <div className="basic-po-grid">
              {/* PO NUMBER */}

              <div className="requestor-field">
                <label>PO Number</label>

                <input
                  type="text"
                  value={isLoading ? "Loading..." : poData?.PONumber || ""}
                  disabled
                />
              </div>

              {/* CUSTOMER NAME */}

              <div className="requestor-field">
                <label>Customer Name</label>

                <input
                  type="text"
                  value={isLoading ? "Loading..." : poData?.CustomerName || ""}
                  disabled
                />
              </div>

              {/* PO DATE */}

              <div className="requestor-field">
                <label>PO Date</label>

                <input
                  type="date"
                  value={poData?.PODate ? poData.PODate.split("T")[0] : ""}
                  disabled
                />
              </div>

              {/* PO AMOUNT */}

              <div className="requestor-field">
                <label>PO Amount</label>

                <input
                  type="text"
                  value={isLoading ? "Loading..." : poData?.POAmount || ""}
                  disabled
                />
              </div>

              {/* PO CATEGORY */}

              <div className="requestor-field">
                <label>PO Category</label>

                <input
                  type="text"
                  name="POCategory"
                  value={extraFields.POCategory}
                  onChange={handleExtraFieldChange}
                  placeholder="Enter PO Category"
                />
              </div>

              {/* PO DESCRIPTION */}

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

              {/* VENDOR CODE */}

              <div className="requestor-field">
                <label>Vendor Code</label>

                <input
                  type="text"
                  name="VendorCode"
                  value={extraFields.VendorCode}
                  onChange={handleExtraFieldChange}
                  placeholder="Enter Vendor Code"
                />
              </div>

              {/* VENDOR NAME */}

              <div className="requestor-field">
                <label>Vendor Name</label>

                <input
                  type="text"
                  name="VendorName"
                  value={extraFields.VendorName}
                  onChange={handleExtraFieldChange}
                  placeholder="Enter Vendor Name"
                />
              </div>

              {/* VENDOR STATE */}

              <div className="requestor-field">
                <label>Vendor State</label>

                <input
                  type="text"
                  name="VendorState"
                  value={extraFields.VendorState}
                  onChange={handleExtraFieldChange}
                  placeholder="Enter Vendor State"
                />
              </div>

              {/* VENDOR ADDRESS */}

              <div className="requestor-field col-span-2">
                <label>Vendor Address</label>

                <input
                  type="text"
                  name="VendorAddress"
                  value={extraFields.VendorAddress}
                  onChange={handleExtraFieldChange}
                  placeholder="Enter Vendor Address"
                />
              </div>

              {/* PAYMENT TERMS */}

              <div className="requestor-field">
                <label>Payment Terms</label>

                <input
                  type="text"
                  name="PaymentTerms"
                  value={extraFields.PaymentTerms}
                  onChange={handleExtraFieldChange}
                  placeholder="Enter Payment Terms"
                />
              </div>

              {/* SUPPLY BY DATE */}

              <div className="requestor-field">
                <label>Supply By Date</label>

                <input
                  type="date"
                  name="SupplyByDate"
                  value={extraFields.SupplyByDate}
                  onChange={handleExtraFieldChange}
                />
              </div>

              <div className="requestor-field">
                <label>Add Attachment</label>

                <input type="file" name="Attachment" />
              </div>
            </div>

            {/* TABLE */}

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

                      {/* ITEM AMOUNT */}

                      <td>
                        <input value={row.ItemAmount} readOnly />
                      </td>

                      {/* GST */}

                      <td>
                        <select
                          className="gst-select"
                          value={row.GST}
                          onChange={(e) =>
                            handleGridChange(row.id, "GST", e.target.value)
                          }
                        >
                          <option value="18">GST 18%</option>
                          {/* <option value="12">CGST / SGST 12%</option> */}
                        </select>
                      </td>

                      {/* GST AMOUNT */}

                      <td>
                        <input value={row.GSTAmount} readOnly />
                      </td>

                      {/* TOTAL AMOUNT */}

                      <td>
                        <input value={row.TotalAmount} readOnly />
                      </td>

                      <td className="action-cell">
                        <button
                          className="icon-btn add-btn"
                          onClick={addRow}
                          type="button"
                        >
                          <FontAwesomeIcon icon={faPlus} />
                        </button>

                        <button
                          className="icon-btn delete-btn"
                          onClick={() => deleteRow(row.id)}
                          type="button"
                        >
                          <FontAwesomeIcon icon={faTimes} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* REMARKS */}

            <div className="remarks-section">
              <div className="requestor-field remarks-field">
                <label>Requestor Remarks</label>

                <textarea
                  name="RequesterRemarks"
                  value={extraFields.RequesterRemarks}
                  onChange={handleExtraFieldChange}
                  placeholder="Enter Remarks"
                />
              </div>
            </div>

            {/* BUTTONS */}

            <div className="bottom-btn-wrapper">
              <button
                className="draft-btn"
                onClick={() => {
                  const payload = getPayload();

                  console.log("Draft Payload :", payload);
                }}
              >
                Save as Draft
              </button>

              <button
                className="submit-btn-new"
                onClick={() => {
                  const payload = getPayload();

                  console.log("Submit Payload :", payload);
                }}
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
