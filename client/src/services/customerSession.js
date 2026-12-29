export function customerToken(){
 const token=localStorage.getItem('userToken');
 if(!token)return null;
 const expiry=Number(localStorage.getItem('userExpired'));
 if(!expiry||expiry<=Date.now())return null;
 return token;
}
export function saveCustomer(data){
 localStorage.setItem('userToken',data.token);
 localStorage.setItem('userExpired',String(data.expiresAt||Date.now()+6*60*60*1000));
 window.dispatchEvent(new Event('rayeva-customer-session'));
}
export function clearCustomer(){localStorage.removeItem('userToken');localStorage.removeItem('userExpired');window.dispatchEvent(new Event('rayeva-customer-session'));}
