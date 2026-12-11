import base64
from datetime import datetime

import requests
from django.conf import settings


def _base_url():
    if settings.MPESA_ENVIRONMENT == "sandbox":
        return "https://sandbox.safaricom.co.ke"
    return "https://api.safaricom.co.ke"


def _password_and_timestamp():
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    shortcode = str(settings.MPESA_SHORTCODE)
    password = base64.b64encode(
        f"{shortcode}{settings.MPESA_PASSKEY}{timestamp}".encode()
    ).decode()
    return shortcode, password, timestamp


def normalize_phone(phone):
    phone = str(phone).strip().replace(" ", "").replace("-", "")

    if phone.startswith("+"):
        phone = phone[1:]

    if phone.startswith("0"):
        phone = "254" + phone[1:]
    elif phone.startswith("7") or phone.startswith("1"):
        phone = "254" + phone

    if len(phone) != 12 or not phone.startswith("254"):
        raise ValueError("Enter a valid Kenyan mobile number.")

    return phone


def get_access_token():
    response = requests.get(
        f"{_base_url()}/oauth/v1/generate?grant_type=client_credentials",
        auth=(
            settings.MPESA_CONSUMER_KEY,
            settings.MPESA_CONSUMER_SECRET,
        ),
        timeout=30,
    )
    if response.status_code != 200:
        raise Exception(
            f"M-Pesa login failed ({response.status_code}): {response.text}"
        )
    return response.json()["access_token"]


def initiate_stk_push(phone, amount, reservation_id):
    token = get_access_token()
    shortcode, password, timestamp = _password_and_timestamp()

    payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": int(amount),
        "PartyA": phone,
        "PartyB": shortcode,
        "PhoneNumber": phone,
        "CallBackURL": settings.MPESA_CALLBACK_URL,
        "AccountReference": f"RES{reservation_id}",
        "TransactionDesc": "Food reservation",
    }

    response = requests.post(
        f"{_base_url()}/mpesa/stkpush/v1/processrequest",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
        timeout=30,
    )

    # Return Safaricom's reply even when it's an error, so the
    # website can show the real reason (e.g. "Invalid CallBackURL").
    try:
        return response.json()
    except ValueError:
        return {"errorMessage": f"M-Pesa error {response.status_code}: {response.text[:200]}"}


def query_stk_status(checkout_request_id):
    """
    Ask Safaricom whether an STK Push was paid.
    Works on localhost because WE call Safaricom (no callback needed).

    Returns the JSON reply, or {} if the payment is still being processed.
    ResultCode "0" means paid. Any other ResultCode means it failed
    (e.g. 1032 = cancelled by user, 1037 = no response, 1 = low balance).
    """
    token = get_access_token()
    shortcode, password, timestamp = _password_and_timestamp()

    payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "CheckoutRequestID": checkout_request_id,
    }

    response = requests.post(
        f"{_base_url()}/mpesa/stkpushquery/v1/query",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
        timeout=30,
    )

    # While the buyer hasn't answered yet, Safaricom replies with an
    # error saying "The transaction is being processed". Treat as pending.
    if response.status_code != 200:
        return {}

    return response.json()