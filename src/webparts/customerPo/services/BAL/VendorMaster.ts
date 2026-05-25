import { ICustomerPoProps } from "../../components/ICustomerPoProps";
import SPCRUDOPS from "../DAL/spcrudops";

export interface IVendorMasterItem {
  Id: number | null;

  Title: string;

  VendorCode: string;

  VendorName: string;

  Address: string;

  CityId: number | null;
  City: string;

  CountryId: number | null;
  Country: string;

  Pincode: string;

  Status: string;

  Created: string | null;
  Modified: string | null;

  CreatedBy: string;
  CreatedById: number | null;

  ModifiedBy: string;
  ModifiedById: number | null;
}

export interface IVendorMasterPayload {
  Title?: string;

  VendorCode?: string;

  VendorName?: string;

  Address?: string;

  CityId?: number | null;

  CountryId?: number | null;

  Pincode?: string;

  Status?: string;
}

export interface IVendorMasterOps {
  getVendorMasterData(
    filter: string,
    orderby: { column: string; isAscending: boolean },
    props: ICustomerPoProps,
  ): Promise<IVendorMasterItem[]>;

  getVendorMasterById(
    id: number,
    props: ICustomerPoProps,
  ): Promise<IVendorMasterItem | null>;

  createVendorMaster(
    payload: IVendorMasterPayload,
    props: ICustomerPoProps,
  ): Promise<any>;

  updateVendorMaster(
    id: number,
    payload: IVendorMasterPayload,
    props: ICustomerPoProps,
  ): Promise<any>;

  deleteVendorMaster(id: number, props: ICustomerPoProps): Promise<any>;
}

export default function VendorMasterOps(): IVendorMasterOps {
  const spCrudOps = SPCRUDOPS();

  const getVendorMasterData = async (
    filter: string,
    orderby: { column: string; isAscending: boolean },
    props: ICustomerPoProps,
  ): Promise<IVendorMasterItem[]> => {
    try {
      const spCrudOpsInstance = await spCrudOps;

      const results = await spCrudOpsInstance.getData(
        "VendorMaster",

        `*,
        City/Id,
        City/Title,
        Country/Id,
        Country/Title,
        Author/Id,
        Author/Title,
        Editor/Id,
        Editor/Title`,

        `City,
        Country,
        Author,
        Editor`,

        filter,
        orderby,
        props,
      );

      const mapped = results.map((item: any) => ({
        Id: item.Id ?? null,

        Title: item.Title ?? "",

        VendorCode: item.VendorCode ?? "",

        VendorName: item.VendorName ?? "",

        Address: item.Address ?? "",

        CityId: item.City?.Id ?? null,
        City: item.City?.Title ?? "",

        CountryId: item.Country?.Id ?? null,
        Country: item.Country?.Title ?? "",

        Pincode: item.Pincode ?? "",

        Status: item.Status ?? "",

        Created: item.Created ?? null,
        Modified: item.Modified ?? null,

        CreatedBy: item.Author?.Title ?? "",
        CreatedById: item.Author?.Id ?? null,

        ModifiedBy: item.Editor?.Title ?? "",
        ModifiedById: item.Editor?.Id ?? null,
      }));

      return mapped;
    } catch (error) {
      console.error("Error fetching VendorMaster data:", error);
      throw error;
    }
  };

  const getVendorMasterById = async (
    id: number,
    props: ICustomerPoProps,
  ): Promise<IVendorMasterItem | null> => {
    try {
      const data = await getVendorMasterData(
        `Id eq ${id}`,
        {
          column: "Id",
          isAscending: false,
        },
        props,
      );

      return data.length > 0 ? data[0] : null;
    } catch (error) {
      console.error("Error fetching VendorMaster by Id:", error);
      throw error;
    }
  };

  const createVendorMaster = async (
    payload: IVendorMasterPayload,
    props: ICustomerPoProps,
  ): Promise<any> => {
    try {
      const spCrudOpsInstance = await spCrudOps;

      return await spCrudOpsInstance.insertData("VendorMaster", payload, props);
    } catch (error) {
      console.error("Error creating VendorMaster:", error);
      throw error;
    }
  };

  const updateVendorMaster = async (
    id: number,
    payload: IVendorMasterPayload,
    props: ICustomerPoProps,
  ): Promise<any> => {
    try {
      const spCrudOpsInstance = await spCrudOps;

      return await spCrudOpsInstance.updateData(
        "VendorMaster",
        id,
        payload,
        props,
      );
    } catch (error) {
      console.error("Error updating VendorMaster:", error);
      throw error;
    }
  };

  const deleteVendorMaster = async (
    id: number,
    props: ICustomerPoProps,
  ): Promise<any> => {
    try {
      const spCrudOpsInstance = await spCrudOps;

      return await spCrudOpsInstance.deleteData("VendorMaster", id, props);
    } catch (error) {
      console.error("Error deleting VendorMaster:", error);
      throw error;
    }
  };

  return {
    getVendorMasterData,
    getVendorMasterById,
    createVendorMaster,
    updateVendorMaster,
    deleteVendorMaster,
  };
}
