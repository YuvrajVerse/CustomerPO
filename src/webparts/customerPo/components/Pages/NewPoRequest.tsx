import * as React from "react";
import { faBars } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Swal from "sweetalert2";
import { useHistory } from "react-router-dom";

import sonaLogo from "../../assets/Images/SonaLogo.jpg";
import userLogo from "../../assets/Images/userLogo.png";

import type { ICustomerPoProps } from "../ICustomerPoProps";

import EmployeeMasterOps from "../../services/BAL/EmployeeMaster";
import "../../services/DAL/spcrudops";
import CustomerPOOps, {
  ICustomerPOPayload,
} from "../../services/BAL/CustomerPOMaster";

import CustomerPORequestIDMasterOps from "../../services/BAL/CustomerPOIncrementalIDMaster";

import "../Pages/CSS/NewPoRequest.scss";
import SPCRUDOPS from "../../services/DAL/spcrudops";
interface IApproverDetails {
  Id: number;
  Name: string;
  Role: string;
  Level: number;
  status: string;
}
const NewPoRequest: React.FC<ICustomerPoProps> = (props) => {
  const history = useHistory();
  const spcrudops = SPCRUDOPS();
  const employeeMasterOps = React.useMemo(() => EmployeeMasterOps(), []);
  const customerPOOps = React.useMemo(() => CustomerPOOps(), []);
  const requestIDOps = React.useMemo(() => CustomerPORequestIDMasterOps(), []);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const currentDate = new Date().toISOString().split("T")[0];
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
    RequestDate: currentDate,
  });
  const [approvers, setApprovers] = React.useState<number[]>([]);
  const [poDetails, setPoDetails] = React.useState({
    PONumber: "",
    CustomerName: "",
    PODate: "",
    POAmount: "",
  });
  const [approverDetails, setApproverDetails] = React.useState<
    IApproverDetails[]
  >([]);
  React.useEffect(() => {
    if (props.userEmail) {
      getEmployeeDetails();
    }
  }, [props.userEmail]);

  // ─────────────────────────────────────────────
  // FETCH EMPLOYEE DETAILS
  // ─────────────────────────────────────────────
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
          RequestDate: currentDate,
        });
        const rmId = emp.ReportingManagerId;
        const hodId = emp.HODId;

        const userApprovers = [rmId, hodId].filter((id): id is number => !!id);

        const uniqueApprovers = userApprovers.filter(
          (value, index, self) => self.indexOf(value) === index,
        );

        setApprovers(uniqueApprovers);

        // 🔥 NEW: Fetch Roles From Matrix
        buildApprovalFlow({
          RMId: emp.ReportingManagerId,
          HODId: emp.HODId,
          RM: emp.ReportingManager,
          HOD: emp.HOD,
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
  // ─────────────────────────────────────────────
  // HANDLE INPUT CHANGE
  // ─────────────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;

    setPoDetails((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ─────────────────────────────────────────────
  // GENERATE UNIQUE REQUEST ID
  // FORMAT : CPO/26/00001
  // ─────────────────────────────────────────────
  const generateCustomerPORequestID = async (): Promise<string> => {
    try {
      const currentYear = new Date().getFullYear();

      const fy = String(currentYear).slice(-2);

      const incrementalData = await requestIDOps.getCustomerPOIncrementalIDData(
        "",
        {
          column: "Id",
          isAscending: false,
        },
        props,
      );

      let nextNumber = 1;

      if (incrementalData && incrementalData.length > 0) {
        nextNumber = Number(incrementalData[0].IncrementalID) + 1;
      }

      // KEEP ONLY 5 DIGITS
      let paddedNumber = nextNumber.toString();

      while (paddedNumber.length < 5) {
        paddedNumber = "0" + paddedNumber;
      }

      // SAVE INCREMENTAL VALUE
      await requestIDOps.createCustomerPOIncrementalID(
        {
          // Title: `INC-${nextNumber}`,

          IncrementalID: nextNumber.toString(),
        },
        props,
      );

      return `CPO/${fy}/${paddedNumber}`;
    } catch (error) {
      console.error("Generate Request ID Error:", error);

      throw error;
    }
  };

  // ─────────────────────────────────────────────
  // BUILD PAYLOAD
  // ─────────────────────────────────────────────
  const buildPayload = (
    isDraft: boolean,
    requestID: string,
  ): ICustomerPOPayload => {
    const approverslist = approvers || [];

    // First approver
    const currentApprover = approverslist.length > 0 ? approverslist[0] : null;

    // Save complete matrix
    const allApproversJson = JSON.stringify(approverDetails);

    // Workflow
    const workflowHistory = [
      {
        CurrentApprover: employeeData.EmployeeName,

        ActionTaken: isDraft ? "Saved as Draft" : "Request Created",

        Comment: "",

        Date: new Date().toISOString(),

        CurrentStatus: isDraft ? "Saved as Draft" : "Submitted",
      },
    ];

    return {
      // General
      Title: "",

      RequestDate: employeeData.RequestDate,

      // Employee
      EmployeeCode: employeeData.EmployeeCode,

      EmployeeName: employeeData.EmployeeName,

      Email: employeeData.EmployeeEmail,

      ContactNo: employeeData.ContactNo ? Number(employeeData.ContactNo) : null,

      Division: employeeData.Division,

      Department: employeeData.Department,

      Location: employeeData.Location,

      RM: employeeData.ReportingManager,

      HOD: employeeData.HOD,

      EmployeeStatus: employeeData.EmployeeStatus,

      // PO
      PONumber: poDetails.PONumber,

      CustomerName: poDetails.CustomerName,

      PODate: poDetails.PODate || null,

      POAmount: poDetails.POAmount ? Number(poDetails.POAmount) : null,

      CustomerPORequestID: requestID,

      // Status
      Status: isDraft ? "Saved as Draft" : "Update PO Information",

      // Approval
      CurrentApproverId: currentApprover,

      ApprovalMatrix: allApproversJson,

      // Workflow
      WorkflowHistory: JSON.stringify(workflowHistory),
    };
  };

  // ─────────────────────────────────────────────
  // SAVE AS DRAFT
  // ─────────────────────────────────────────────
  const handleSaveAsDraft = async (): Promise<void> => {
    const { PONumber, CustomerName, PODate, POAmount } = poDetails;
    if (!PONumber || !CustomerName || !PODate || !POAmount) {
      Swal.fire({
        title: "Validation",
        text: "Please fill all required fields.",
        icon: "warning",
      });

      return;
    }

    if (Number(POAmount) <= 0) {
      Swal.fire({
        title: "Validation",
        text: "PO Amount must be greater than zero.",
        icon: "warning",
      });

      return;
    }

    setIsSaving(true);

    try {
      const requestID = await generateCustomerPORequestID();

      const response = await customerPOOps.createCustomerPO(
        buildPayload(true, requestID),
        props,
      );

      const itemId = response?.data?.Id || response?.Id || response;

      Swal.fire({
        title: "Draft Saved",
        text: `Draft saved successfully. Request ID: ${requestID}`,
        icon: "success",
      }).then(() => {
        history.push("/UserDashboard");
      });

      console.log("Saved Item ID:", itemId);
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

  // ─────────────────────────────────────────────
  // SUBMIT REQUEST
  // ─────────────────────────────────────────────
  const handleSubmit = async (): Promise<void> => {
    const { PONumber, CustomerName, PODate, POAmount } = poDetails;
    const approverslist = approvers || [];

    // Current approver
    const currentApprover = approverslist.length > 0 ? approverslist[0] : null;

    // ONLY ONE next approver
    const nextApprover = approverslist.length > 1 ? approverslist[1] : null;

    // Save ALL approvers as JSON
    const allApproversJson = JSON.stringify(approverDetails);

    const now = new Date().toLocaleString();

    const workflowHistory = [
      {
        CurrentApprover: employeeData.EmployeeName,
        ActionTaken: "Request Created",
        Comment: "",
        Date: new Date().toISOString(),
        CurrentStatus: "Submitted",
      },
    ];

    if (!PONumber || !CustomerName || !PODate || !POAmount) {
      Swal.fire({
        title: "Validation",
        text: "Please fill all required fields.",
        icon: "warning",
      });

      return;
    }

    if (Number(POAmount) <= 0) {
      Swal.fire({
        title: "Validation",
        text: "PO Amount must be greater than zero.",
        icon: "warning",
      });

      return;
    }

    setIsSaving(true);

    try {
      const requestID = await generateCustomerPORequestID();

      const response = await customerPOOps.createCustomerPO(
        buildPayload(false, requestID),
        props,
      );

      const itemId = response?.data?.Id || response?.Id || response;

      Swal.fire({
        title: "Success",
        text:
          `PO Request submitted successfully. ` + `Request ID: ${requestID}`,
        icon: "success",
      }).then(() => {
        history.push("/UserDashboard");
      });

      console.log("Submitted Item ID:", itemId);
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

  //-----------Build ApprovalFlow------------------------
  const buildApprovalFlow = async (employeeData: any) => {
    try {
      const sp = await spcrudops;

      const baseApprovers: IApproverDetails[] = [];

      if (employeeData.RMId) {
        baseApprovers.push({
          Id: employeeData.RMId,
          Name: employeeData.RM,
          Role: "RM",
          Level: 1,
          status: "Pending",
        });
      }

      if (employeeData.HODId) {
        baseApprovers.push({
          Id: employeeData.HODId,
          Name: employeeData.HOD,
          Role: "HOD",
          Level: 2,
          status: "",
        });
      }

      // 🔥 Map UI type to Backend RequestType

      const matrixData = await sp.getData(
        "CustomerPOApprovalMatrix",
        "Title,Role,Approver/Id,Approver/Title,Level/Level",
        "Approver,Level",
        `Status eq 'Active'`,
        { column: "Level", isAscending: true },
        //5000,
        props,
      );

      const matrixApprovers = matrixData.map((item: any, index: number) => ({
        Id: item.Approver?.Id,
        Name: item.Approver?.Title,
        Role: item.Role,
        Level: baseApprovers.length + index + 1,
        status: "",
      }));

      //Keep all approvers including duplicates
      const fullFlow = [...baseApprovers, ...matrixApprovers];

      //First approver should always be pending
      if (fullFlow.length > 0) {
        fullFlow[0].status = "Pending";
      }

      setApproverDetails(fullFlow);
      setApprovers(fullFlow.map((a) => a.Id));
    } catch (error) {
      console.error("Error building approval flow:", error);
    }
  };

  // ─────────────────────────────────────────────
  // READ ONLY FIELD
  // ─────────────────────────────────────────────
  const InfoField: React.FC<{
    label: string;
    value: string;
  }> = ({ label, value }) => (
    <div className="info-field">
      <div className="info-row">
        <span className="label">{label}</span>

        <span className="colon">:</span>

        <span className="value">{isLoading ? "Loading..." : value || "-"}</span>
      </div>
    </div>
  );

  return (
    <section className="po-wrapper">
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
            <h2 className="page-title">Basic PO Form</h2>
          </div>
          {/* APPROVAL RIBBON */}
          <div className="approval-ribbon">
            {/* Initiator */}
            <div className="ribbon-step current">{props.userDisplayName}</div>

            {/* Approvers */}
            {approverDetails.map((approver, index) => (
              <div key={index} className="ribbon-step pending">
                {approver.Name}
              </div>
            ))}
          </div>
          {/* REQUESTOR INFORMATION */}
          <div className="form-container">
            <div className="section-heading">Requestor Information</div>

            <div className="info-grid">
              <InfoField
                label="Employee Code"
                value={employeeData.EmployeeCode}
              />

              <InfoField
                label="Employee Name"
                value={employeeData.EmployeeName}
              />

              <InfoField label="Department" value={employeeData.Department} />

              <InfoField
                label="Employee Status"
                value={employeeData.EmployeeStatus}
              />

              <InfoField label="Division" value={employeeData.Division} />

              <InfoField label="Location" value={employeeData.Location} />

              {/* CONTACT + EMAIL + REQUEST DATE */}
              <div className="triple-row">
                <InfoField label="Contact No." value={employeeData.ContactNo} />

                <InfoField label="Email" value={employeeData.EmployeeEmail} />

                <InfoField
                  label="Request Date"
                  value={employeeData.RequestDate}
                />
              </div>

              {/* RM + HOD */}
              <div className="triple-row">
                <InfoField label="RM" value={employeeData.ReportingManager} />

                <InfoField label="HOD" value={employeeData.HOD} />

                {/* Empty column for alignment */}
                <div></div>
              </div>
            </div>
          </div>

          {/* BASIC PO DETAILS */}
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

          {/* BUTTONS */}
          <div className="bottom-btn-wrapper">
            {/* <button
              className="draft-btn"
              onClick={handleSaveAsDraft}
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save as Draft"}
            </button> */}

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
