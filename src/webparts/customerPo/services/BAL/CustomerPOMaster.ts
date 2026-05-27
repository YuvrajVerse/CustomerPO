// CustomerPOMaster.ts

import { ICustomerPoProps } from "../../components/ICustomerPoProps";
import SPCRUDOPS from "../DAL/spcrudops";

export interface ICustomerPOItem {
  Id: number | null;

  Title: string;

  RequestDate: string | null;

  EmployeeCode: string;
  EmployeeName: string;
  Email: string;
  ContactNo: number | null;

  Division: string;
  Department: string;
  Location: string;

  RM: string;
  HOD: string;

  EmployeeStatus: string;

  PONumber: string;
  CustomerName: string;

  PODate: string | null;
  POAmount: number | null;

  CustomerPORequestID: string;

  POCategory: string;
  PODescription: string;

  VendorCode: string;
  VendorName: string;
  VendorState: string;
  VendorAddress: string;

  PaymentTerms: string;

  SupplyByDate: string | null;

  ItemDetails: string;

  // UPDATED
  WorkflowHistory: string;

  CurrentApprover: string;

  CurrentApproverId: number | null;

  ApprovalMatrix: string;

  Status: string;

  RequesterRemarks: string;

  ApproverRemarks: string;

  Created: string | null;
  Modified: string | null;

  CreatedBy: string;
  CreatedById: number | null;

  ModifiedBy: string;
  ModifiedById: number | null;
}

export interface ICustomerPOPayload {
  Title?: string;

  RequestDate?: string | null;

  EmployeeCode?: string;
  EmployeeName?: string;
  Email?: string;
  ContactNo?: number | null;

  Division?: string;
  Department?: string;
  Location?: string;

  RM?: string;
  HOD?: string;

  EmployeeStatus?: string;

  PONumber?: string;
  CustomerName?: string;

  PODate?: string | null;
  POAmount?: number | null;

  CustomerPORequestID?: string;

  POCategory?: string;
  PODescription?: string;

  VendorCode?: string;
  VendorName?: string;
  VendorState?: string;
  VendorAddress?: string;

  PaymentTerms?: string;

  SupplyByDate?: string | null;

  ItemDetails?: string;

  // UPDATED
  WorkflowHistory?: string;

  CurrentApprover?: string;

  CurrentApproverId?: number | null;

  ApprovalMatrix?: string;

  Status?: string;

  RequesterRemarks?: string;

  ApproverRemarks?: string;
}

export interface ICustomerPOOps {
  getCustomerPOData(
    filter: string,
    orderby: { column: string; isAscending: boolean },
    props: ICustomerPoProps,
  ): Promise<ICustomerPOItem[]>;

  getCustomerPOById(
    id: number,
    props: ICustomerPoProps,
  ): Promise<ICustomerPOItem | null>;

  createCustomerPO(
    payload: ICustomerPOPayload,
    props: ICustomerPoProps,
  ): Promise<any>;

  updateCustomerPO(
    id: number,
    payload: ICustomerPOPayload,
    props: ICustomerPoProps,
  ): Promise<any>;

  deleteCustomerPO(id: number, props: ICustomerPoProps): Promise<any>;
}

export default function CustomerPOOps(): ICustomerPOOps {
  const spCrudOps = SPCRUDOPS();

  const getCustomerPOData = async (
    filter: string,
    orderby: { column: string; isAscending: boolean },
    props: ICustomerPoProps,
  ): Promise<ICustomerPOItem[]> => {
    try {
      const spCrudOpsInstance = await spCrudOps;

      const results = await spCrudOpsInstance.getData(
        "CustomerPO",

        `*,
        CurrentApprover/Id,
        CurrentApprover/Title,
        Author/Id,
        Author/Title,
        Editor/Id,
        Editor/Title`,

        `CurrentApprover,
        Author,
        Editor`,

        filter,
        orderby,
        props,
      );

      const mapped: ICustomerPOItem[] = results.map((item: any) => ({
        Id: item.Id ?? null,

        Title: item.Title ?? "",

        RequestDate: item.RequestDate ?? null,

        EmployeeCode: item.EmployeeCode ?? "",
        EmployeeName: item.EmployeeName ?? "",
        Email: item.Email ?? "",
        ContactNo: item.ContactNo ?? null,

        Division: item.Division ?? "",
        Department: item.Department ?? "",
        Location: item.Location ?? "",

        RM: item.RM ?? "",
        HOD: item.HOD ?? "",

        EmployeeStatus: item.EmployeeStatus ?? "",

        PONumber: item.PONumber ?? "",
        CustomerName: item.CustomerName ?? "",

        PODate: item.PODate ?? null,
        POAmount: item.POAmount ?? null,

        CustomerPORequestID: item.CustomerPORequestID ?? "",

        POCategory: item.POCategory ?? "",
        PODescription: item.PODescription ?? "",

        VendorCode: item.VendorCode ?? "",
        VendorName: item.VendorName ?? "",
        VendorState: item.VendorState ?? "",
        VendorAddress: item.VendorAddress ?? "",

        PaymentTerms: item.PaymentTerms ?? "",

        SupplyByDate: item.SupplyByDate ?? null,

        ItemDetails: item.ItemDetails ?? "",

        // UPDATED
        WorkflowHistory: item.WorkflowHistory ?? "",

        CurrentApprover: item.CurrentApprover?.Title ?? "",

        CurrentApproverId: item.CurrentApprover?.Id ?? null,

        ApprovalMatrix: item.ApprovalMatrix ?? "",

        Status: item.Status ?? "",

        RequesterRemarks: item.RequesterRemarks ?? "",

        ApproverRemarks: item.ApproverRemarks ?? "",

        Created: item.Created ?? null,
        Modified: item.Modified ?? null,

        CreatedBy: item.Author?.Title ?? "",
        CreatedById: item.Author?.Id ?? null,

        ModifiedBy: item.Editor?.Title ?? "",
        ModifiedById: item.Editor?.Id ?? null,
      }));

      return mapped;
    } catch (error) {
      console.error("Error fetching CustomerPO data:", error);
      throw error;
    }
  };

  const getCustomerPOById = async (
    id: number,
    props: ICustomerPoProps,
  ): Promise<ICustomerPOItem | null> => {
    try {
      const data = await getCustomerPOData(
        `Id eq ${id}`,
        {
          column: "Id",
          isAscending: false,
        },
        props,
      );

      return data.length > 0 ? data[0] : null;
    } catch (error) {
      console.error("Error fetching CustomerPO by Id:", error);
      throw error;
    }
  };

  const createCustomerPO = async (
    payload: ICustomerPOPayload,
    props: ICustomerPoProps,
  ): Promise<any> => {
    try {
      const spCrudOpsInstance = await spCrudOps;

      return await spCrudOpsInstance.insertData(
        "CustomerPO",
        payload,
        props,
      );
    } catch (error) {
      console.error("Error creating CustomerPO:", error);
      throw error;
    }
  };

  const updateCustomerPO = async (
    id: number,
    payload: ICustomerPOPayload,
    props: ICustomerPoProps,
  ): Promise<any> => {
    try {
      const spCrudOpsInstance = await spCrudOps;

      return await spCrudOpsInstance.updateData(
        "CustomerPO",
        id,
        payload,
        props,
      );
    } catch (error) {
      console.error("Error updating CustomerPO:", error);
      throw error;
    }
  };

  const deleteCustomerPO = async (
    id: number,
    props: ICustomerPoProps,
  ): Promise<any> => {
    try {
      const spCrudOpsInstance = await spCrudOps;

      return await spCrudOpsInstance.deleteData(
        "CustomerPO",
        id,
        props,
      );
    } catch (error) {
      console.error("Error deleting CustomerPO:", error);
      throw error;
    }
  };

  return {
    getCustomerPOData,
    getCustomerPOById,
    createCustomerPO,
    updateCustomerPO,
    deleteCustomerPO,
  };
}