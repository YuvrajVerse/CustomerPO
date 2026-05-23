// CustomerPOIncrementalIDMaster.ts

import { ICustomerPoProps } from "../../components/ICustomerPoProps";
import SPCRUDOPS from "../DAL/spcrudops";

export interface ICustomerPOIncrementalIDItem {
  Id: number | null;

  Title: string;

  IncrementalID: string;

  Created: string | null;

  Modified: string | null;

  CreatedBy: string;

  CreatedById: number | null;

  ModifiedBy: string;

  ModifiedById: number | null;
}

export interface ICustomerPOIncrementalIDPayload {
  Title?: string;

  IncrementalID?: string;
}

export interface ICustomerPOIncrementalIDOps {

  getCustomerPOIncrementalIDData(
    Filter: string,
    OrderBy: { column: string; isAscending: boolean } | any,
    props: ICustomerPoProps
  ): Promise<ICustomerPOIncrementalIDItem[]>;

  getCustomerPOIncrementalIDById(
    id: number,
    props: ICustomerPoProps
  ): Promise<ICustomerPOIncrementalIDItem | null>;

  createCustomerPOIncrementalID(
    payload: ICustomerPOIncrementalIDPayload,
    props: ICustomerPoProps
  ): Promise<any>;

  updateCustomerPOIncrementalID(
    id: number,
    payload: ICustomerPOIncrementalIDPayload,
    props: ICustomerPoProps
  ): Promise<any>;

  getNextCustomerPORequestID(
    props: ICustomerPoProps
  ): Promise<string>;
}

const LIST_NAME = "CustomerPOIncrementalID";

const SELECT_FIELDS = `
  Id,
  Title,
  IncrementalID,
  Created,
  Modified,
  Author/Id,
  Author/Title,
  Editor/Id,
  Editor/Title
`;

const EXPAND_FIELDS = `
  Author,
  Editor
`;

const mapItem = (
  item: any
): ICustomerPOIncrementalIDItem => ({

  Id: item.Id ?? null,

  Title: item.Title ?? "",

  IncrementalID: item.IncrementalID ?? "",

  Created: item.Created ?? null,

  Modified: item.Modified ?? null,

  CreatedBy: item.Author?.Title ?? "",

  CreatedById: item.Author?.Id ?? null,

  ModifiedBy: item.Editor?.Title ?? "",

  ModifiedById: item.Editor?.Id ?? null,
});

export default function CustomerPOIncrementalIDOps(): ICustomerPOIncrementalIDOps {

  const spCrudOps = SPCRUDOPS();

  const validateProps = (
    props: ICustomerPoProps
  ): void => {

    if (!props) {
      throw new Error(
        "[CustomerPOIncrementalIDOps] props is undefined."
      );
    }

    if (!props.currentSPContext?.pageContext) {
      throw new Error(
        "[CustomerPOIncrementalIDOps] SharePoint context is not initialized."
      );
    }
  };

  const getCustomerPOIncrementalIDData = async (
    Filter: string,
    OrderBy: { column: string; isAscending: boolean } | any,
    props: ICustomerPoProps
  ): Promise<ICustomerPOIncrementalIDItem[]> => {

    validateProps(props);

    try {

      const spCrudOpsInstance = await spCrudOps;

      const results = await spCrudOpsInstance.getData(
        LIST_NAME,
        SELECT_FIELDS,
        EXPAND_FIELDS,
        Filter,
        OrderBy,
        props
      );

      return results.map(mapItem);

    } catch (error) {

      console.error(
        "[CustomerPOIncrementalIDOps] getCustomerPOIncrementalIDData error:",
        error
      );

      throw error;
    }
  };

  const getCustomerPOIncrementalIDById = async (
    id: number,
    props: ICustomerPoProps
  ): Promise<ICustomerPOIncrementalIDItem | null> => {

    validateProps(props);

    try {

      const result = await getCustomerPOIncrementalIDData(
        `Id eq ${id}`,
        "",
        props
      );

      return result.length > 0
        ? result[0]
        : null;

    } catch (error) {

      console.error(
        "[CustomerPOIncrementalIDOps] getCustomerPOIncrementalIDById error:",
        error
      );

      throw error;
    }
  };

  const createCustomerPOIncrementalID = async (
    payload: ICustomerPOIncrementalIDPayload,
    props: ICustomerPoProps
  ): Promise<any> => {

    validateProps(props);

    try {

      const spCrudOpsInstance = await spCrudOps;

      return await spCrudOpsInstance.insertData(
        LIST_NAME,
        sanitisePayload(payload),
        props
      );

    } catch (error) {

      console.error(
        "[CustomerPOIncrementalIDOps] createCustomerPOIncrementalID error:",
        error
      );

      throw error;
    }
  };

  const updateCustomerPOIncrementalID = async (
    id: number,
    payload: ICustomerPOIncrementalIDPayload,
    props: ICustomerPoProps
  ): Promise<any> => {

    validateProps(props);

    try {

      const spCrudOpsInstance = await spCrudOps;

      return await spCrudOpsInstance.updateData(
        LIST_NAME,
        id,
        sanitisePayload(payload),
        props
      );

    } catch (error) {

      console.error(
        "[CustomerPOIncrementalIDOps] updateCustomerPOIncrementalID error:",
        error
      );

      throw error;
    }
  };

  const getNextCustomerPORequestID = async (
    props: ICustomerPoProps
  ): Promise<string> => {

    validateProps(props);

    try {

      const currentYear = new Date().getFullYear();

      const fy = (currentYear % 100).toString();

      const records = await getCustomerPOIncrementalIDData(
        "",
        {
          column: "Id",
          isAscending: false,
        },
        props
      );

      let nextNumber = 1;

      if (records.length > 0) {

        const latest = records[0];

        const currentIncrement = parseInt(
          latest.IncrementalID || "0",
          10
        );

        nextNumber = currentIncrement + 1;
      }

      // padStart alternative for old TS target
      let paddedNumber = nextNumber.toString();

      while (paddedNumber.length < 5) {
        paddedNumber = "0" + paddedNumber;
      }

      const requestID = `CPO/${fy}/${paddedNumber}`;

      await createCustomerPOIncrementalID(
        {
          IncrementalID: nextNumber.toString(),
        },
        props
      );

      return requestID;

    } catch (error) {

      console.error(
        "[CustomerPOIncrementalIDOps] getNextCustomerPORequestID error:",
        error
      );

      throw error;
    }
  };

  return {
    getCustomerPOIncrementalIDData,

    getCustomerPOIncrementalIDById,

    createCustomerPOIncrementalID,

    updateCustomerPOIncrementalID,

    getNextCustomerPORequestID,
  };
}

function sanitisePayload(
  payload: ICustomerPOIncrementalIDPayload
): Record<string, any> {

  const cleanedPayload: Record<string, any> = {};

  Object.keys(payload).forEach((key) => {

    const typedKey =
      key as keyof ICustomerPOIncrementalIDPayload;

    const value = payload[typedKey];

    if (value !== undefined) {
      cleanedPayload[key] = value;
    }
  });

  return cleanedPayload;
}