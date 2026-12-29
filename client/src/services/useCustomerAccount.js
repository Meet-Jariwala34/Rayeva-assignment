import {useContext} from 'react';
import {CustomerAccountContext} from './customerAccountContext';
export function useCustomerSession(){return useContext(CustomerAccountContext);}
export function useCustomerAccount(){return useCustomerSession().account;}
