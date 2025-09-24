export const ErrorResponse = (message: string = "", data: any = null) => {
  return {
    message,
    success: false,
    data,
  };
};

export const SuccessResponse = (message: string = "", data: any = null) => {
  return {
    message,
    success: true,
    data,
  };
};
