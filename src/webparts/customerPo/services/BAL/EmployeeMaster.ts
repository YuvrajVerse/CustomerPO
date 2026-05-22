import { ICustomerPoProps } from "../../components/ICustomerPoProps";
import SPCRUDOPS from "../DAL/spcrudops";

export interface IEmployeeMasterOps {
  getEmployeeMasterData(
    Filter: any,
    orderby: any,
    props: ICustomerPoProps,
  ): Promise<any[]>;
}

export default function EmployeeMasterOps(): IEmployeeMasterOps {
  const spCrudOps = SPCRUDOPS();

  const getEmployeeMasterData = async (
    Filter: any,
    orderby: any,
    props: ICustomerPoProps,
  ): Promise<any[]> => {
    if (!props) {
      throw new Error("[EmployeeMasterOps] props is undefined.");
    }

    if (!props.currentSPContext || !props.currentSPContext.pageContext) {
      throw new Error(
        "[EmployeeMasterOps] SharePoint context is not initialized.",
      );
    }

    try {
      const spCrudOpsInstance = await spCrudOps;

      const results = await spCrudOpsInstance.getData(
        "EmployeeMaster",

        `*,
        ReportingManager/Id,
        ReportingManager/Title,
        ReportingManager/EMail,

        HOD/Id,
        HOD/Title,
        HOD/EMail,

        Finance/Id,
        Finance/Title,
        Finance/EMail,

        Employee/Id,
        Employee/Title,
        Employee/EMail,

        Author/Id,
        Author/Title,

        Editor/Id,
        Editor/Title`,

        `ReportingManager,
        HOD,
        Finance,
        Employee,
        Author,
        Editor`,

        Filter,
        orderby,
        props,
      );

      const mapped = results.map((item: any) => ({
        ...item,

        Id: item.Id ?? null,

        Title: item.Title ?? "",

        EmployeeName: item.EmployeeName ?? "",

        EmployeeEmail: item.EmployeeEmail ?? "",

        ContactNo: item.ContactNo ?? "",

        EmployeeStatus: item.EmployeeStatus ?? "",

        Division: item.Division ?? "",

        Location: item.Location ?? "",

        EmployeeCode: item.EmployeeCode ?? "",

        Status: item.Status ?? "",

        Department: item.Department ?? "",

        CostCenter: item.CostCenter ?? "",

        CostCenterDescription: item.CostCenterDescription ?? "",

        ReportingManager: item.ReportingManager?.Title ?? "",

        ReportingManagerId: item.ReportingManager?.Id ?? null,

        ReportingManagerEmail: item.ReportingManager?.EMail ?? "",

        HOD: item.HOD?.Title ?? "",

        HODId: item.HOD?.Id ?? null,

        HODEmail: item.HOD?.EMail ?? "",

        Finance: item.Finance?.Title ?? "",

        FinanceId: item.Finance?.Id ?? null,

        FinanceEmail: item.Finance?.EMail ?? "",

        Employee: item.Employee?.Title ?? "",

        EmployeeId: item.Employee?.Id ?? null,

        EmployeeLoginEmail: item.Employee?.EMail ?? "",

        Created: item.Created ?? null,

        Modified: item.Modified ?? null,

        CreatedBy: item.Author?.Title ?? "",

        CreatedById: item.Author?.Id ?? null,

        ModifiedBy: item.Editor?.Title ?? "",

        ModifiedById: item.Editor?.Id ?? null,
      }));

      return mapped;
    } catch (error) {
      console.error("Error in EmployeeMasterOps:", error);

      throw error;
    }
  };

  return {
    getEmployeeMasterData,
  };
}
