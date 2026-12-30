export interface State {
  id: number;
  name: string;
}

export interface City {
  id: number;
  city: string;
  state_id: number;
}

export interface StateCitiesResponse {
  states: State[];
  cities: City[];
}

export interface UploadFileRequest {
  tableName: string;
  columnName: string;
  recordId: number;
}
