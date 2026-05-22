// NewPoRequest.tsx

import * as React from "react";
import { faBars } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Swal from "sweetalert2";
import { useHistory } from "react-router-dom";
import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";
import type { ICustomerPoProps } from "../ICustomerPoProps";

import EmployeeMasterOps from "../../services/BAL/EmployeeMaster";
import CustomerPOOps, {
  ICustomerPOPayload,
} from "../../services/BAL/CustomerPOMaster";

import "../Pages/CSS/NewPoRequest.scss";

const NewPoRequest: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();

  const employeeMasterOps = React.useMemo(() => EmployeeMasterOps(), []);
  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);

  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const [employeeData, setEmployeeData] = React.useState({
    EmployeeCode: "",
    EmployeeName: "",
    Division: "",
    Location: "",
    EmployeeEmail: "",
    ReportingManager: "",
    HOD: "",
    ContactNo: "",
    EmployeeStatus: "",
    Department: "",
  });

  const [poDetails, setPoDetails] = React.useState({
    PONumber: "",
    CustomerName: "",
    PODate: "",
    POAmount: "",
  });

  React.useEffect(() => {
    if (props.userEmail) {
      getEmployeeDetails();
    }
  }, [props.userEmail]);

  const getEmployeeDetails = async (): Promise<void> => {
    setIsLoading(true);

    try {
      const response = await employeeMasterOps.getEmployeeMasterData(
        `Employee/EMail eq '${props.userEmail}'`,
        "",
        props,
      );

      if (response.length > 0) {
        const emp = response[0];

        setEmployeeData({
          EmployeeCode: emp.EmployeeCode || "",
          EmployeeName: emp.EmployeeName || "",
          Division: emp.Division || "",
          Location: emp.Location || "",
          EmployeeEmail: emp.EmployeeEmail || "",
          ReportingManager: emp.ReportingManager || "",
          HOD: emp.HOD || "",
          ContactNo: emp.ContactNo || "",
          EmployeeStatus: emp.EmployeeStatus || "",
          Department: emp.Department || "",
        });
      }
    } catch (error) {
      console.error("Employee fetch error:", error);

      Swal.fire({
        title: "Error",
        text: "Failed to load employee details.",
        icon: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSidebar = (): void => {
    setIsSidebarOpen((prev) => !prev);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;

    setPoDetails((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const buildPayload = (isDraft: boolean): ICustomerPOPayload => ({
    Title: `PO-${poDetails.PONumber || "DRAFT"}-${Date.now()}`,

    RequestDate: new Date().toISOString(),

    EmployeeCode: employeeData.EmployeeCode,

    EmployeeName: employeeData.EmployeeName,

    Email: employeeData.EmployeeEmail,

    ContactNo: employeeData.ContactNo ? Number(employeeData.ContactNo) : null,

    Division: employeeData.Division,

    Location: employeeData.Location,

    RM: employeeData.ReportingManager,

    HOD: employeeData.HOD,

    EmployeeStatus: employeeData.EmployeeStatus,

    PONumber: poDetails.PONumber,

    CustomerPORequestID: poDetails.PONumber,

    CustomerName: poDetails.CustomerName,

    PODate: poDetails.PODate || null,

    POAmount: poDetails.POAmount ? Number(poDetails.POAmount) : null,

    Status: isDraft ? "Saved As Draft" : "Update PO Information",

    CurrentApprover: isDraft ? "" : employeeData.ReportingManager,

    WorkflowHistory: "",
  });

  const handleSaveAsDraft = async (): Promise<void> => {
    setIsSaving(true);

    try {
      const response = await customerPOOps.createCustomerPO(
        buildPayload(true),
        props,
      );

      const itemId = response?.data?.Id || response?.Id || response;

      Swal.fire({
        title: "Draft Saved",
        text: `Draft saved successfully. ID: ${itemId}`,
        icon: "success",
      });
    } catch (error) {
      console.error("Draft save error:", error);

      Swal.fire({
        title: "Error",
        text: "Failed to save draft.",
        icon: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (): Promise<void> => {
    const { PONumber, CustomerName, PODate, POAmount } = poDetails;

    if (!PONumber || !CustomerName || !PODate || !POAmount) {
      Swal.fire({
        title: "Validation Error",
        text: "Please fill all required fields.",
        icon: "warning",
      });

      return;
    }

    setIsSaving(true);

    try {
      const response = await customerPOOps.createCustomerPO(
        buildPayload(false),
        props,
      );

      const itemId = response?.data?.Id || response?.Id || response;

      Swal.fire({
        title: "Success",
        text: `PO Request submitted successfully. ID: ${itemId}`,
        icon: "success",
      }).then(() => {
        history.push("/UserDashboard");
      });
    } catch (error) {
      console.error("Submit error:", error);

      Swal.fire({
        title: "Error",
        text: "Failed to submit PO request.",
        icon: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const ReadOnlyField: React.FC<{
    label: string;
    value: string;
  }> = ({ label, value }) => (
    <div className="requestor-field">
      <label>{label}</label>

      <input type="text" value={isLoading ? "Loading..." : value} disabled />
    </div>
  );

  return (
    <section className="po-wrapper">
      <div className={`po-sidebar ${isSidebarOpen ? "open" : "close"}`}>
        <div className="menu-icon" onClick={toggleSidebar}>
          <FontAwesomeIcon icon={faBars} />
        </div>
      </div>

      <div className="po-main">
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

        <div className="po-body">
          <div className="page-header">
            <h2 className="page-title">Basic PO Form</h2>
          </div>

          <div className="form-container">
            <div className="section-heading">Requestor Information</div>

            <div className="requestor-grid">
              <ReadOnlyField
                label="Employee Code"
                value={employeeData.EmployeeCode}
              />

              <ReadOnlyField
                label="Employee Name"
                value={employeeData.EmployeeName}
              />

              <ReadOnlyField
                label="Department"
                value={employeeData.Department}
              />

              <ReadOnlyField
                label="Employee Status"
                value={employeeData.EmployeeStatus}
              />

              <ReadOnlyField label="Division" value={employeeData.Division} />

              <ReadOnlyField label="Location" value={employeeData.Location} />

              <ReadOnlyField
                label="Contact No."
                value={employeeData.ContactNo}
              />

              <div className="requestor-field"></div>

              <div className="requestor-field col-span-2">
                <label>Email</label>

                <input
                  type="text"
                  value={isLoading ? "Loading..." : employeeData.EmployeeEmail}
                  disabled
                />
              </div>

              <ReadOnlyField
                label="Reporting Manager"
                value={employeeData.ReportingManager}
              />

              <ReadOnlyField label="HOD" value={employeeData.HOD} />
            </div>
          </div>

          <div className="form-container second-form">
            <div className="section-heading black-heading">
              Basic PO Details
            </div>

            <div className="basic-po-grid">
              <div className="requestor-field">
                <label>
                  PO Number
                  <span className="required">*</span>
                </label>

                <input
                  type="text"
                  name="PONumber"
                  value={poDetails.PONumber}
                  onChange={handleChange}
                  placeholder="Enter PO Number"
                />
              </div>

              <div className="requestor-field">
                <label>
                  Customer Name
                  <span className="required">*</span>
                </label>

                <input
                  type="text"
                  name="CustomerName"
                  value={poDetails.CustomerName}
                  onChange={handleChange}
                  placeholder="Enter Customer Name"
                />
              </div>

              <div className="requestor-field">
                <label>
                  PO Date
                  <span className="required">*</span>
                </label>

                <input
                  type="date"
                  name="PODate"
                  value={poDetails.PODate}
                  onChange={handleChange}
                />
              </div>

              <div className="requestor-field">
                <label>
                  PO Amount
                  <span className="required">*</span>
                </label>

                <input
                  type="number"
                  name="POAmount"
                  value={poDetails.POAmount}
                  onChange={handleChange}
                  placeholder="Enter Amount"
                  min="0"
                />
              </div>
            </div>
          </div>

          <div className="bottom-btn-wrapper">
            <button
              className="draft-btn"
              onClick={handleSaveAsDraft}
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save as Draft"}
            </button>

            <button
              className="submit-btn-new"
              onClick={handleSubmit}
              disabled={isSaving}
            >
              {isSaving ? "Submitting..." : "Submit"}
            </button>

            <button
              className="exit-btn"
              onClick={() => history.push("/UserDashboard")}
              disabled={isSaving}
            >
              Exit
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default NewPoRequest;
