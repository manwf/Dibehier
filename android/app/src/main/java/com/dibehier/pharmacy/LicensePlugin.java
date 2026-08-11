package com.dibehier.pharmacy;
import android.content.Context;
import android.content.SharedPreferences;
import android.provider.Settings;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.PluginMethod;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.util.Locale;

@CapacitorPlugin(name = "License")
public class LicensePlugin extends Plugin {
    private static final String PREFS = "dibehier_license";
    private static final String LICENSE_CODE = "license_code";
    private static final String PUBLIC_KEY_PEM = "-----BEGIN PUBLIC KEY-----\nMIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAy5blxCYRupT6Nqs/NCwY\nTNKKObFR/hEVvMR8ra/JHsjAl/juC04CrPY9XfcjFUoGZlY/IxTCZnDGxLI0WdB+\n/Rr0xziNQlWEiHVCffbLlG2UbHoQGeC2770ClB6js38vkTnNx+dZHRxO5on1JOIW\nG2KLhQKjX6/ga+tPBg3obGt0IIcfLw7iQXAkR177HEWFdqvLdY+L+svSsAmZoOCd\njTSOmZWHxEosQCLmxZZmTEPKaIoPurUUhfX1F11hDw7oBMUzCr5WamNoeEUg7tuJ\nByhxD2MRjrBszD0piaUAEEIs4HQ5R3X3Wqky5ExowmHdiq+hWSkc6uLfu5Pk9huX\ngS8FHJveXFG3zre6EDre9aFsLs+/SEQqQInqa9kWbU4l4K/gxNQH+j6j2+Hmt2a8\nuQRXM5rSWKD00L0Gf3C/BdEZ6HvWc9sy531No4A63wPzgB0vyR1UoCoRTuVNWdQ2\nkb72xFb2Glim1M8GHtW8PU7BVkFInOpUvCggORw2JQfdAgMBAAE=\n-----END PUBLIC KEY-----";

    @PluginMethod public void getDeviceId(PluginCall call) {
        try { JSObject r=new JSObject(); r.put("deviceId",getDeviceIdValue()); call.resolve(r); }
        catch(Exception e){ call.reject("Unable to read device identifier.",e); }
    }
    @PluginMethod public void getStatus(PluginCall call) {
        try { call.resolve(toJSObject(verifyStoredLicense())); }
        catch(Exception e){ JSObject r=new JSObject(); r.put("active",false); r.put("deviceId",getDeviceIdValue()); r.put("message","No valid activation is stored on this device."); call.resolve(r); }
    }
    @PluginMethod public void activate(PluginCall call) {
        String code=call.getString("licenseCode");
        if(code==null||code.trim().isEmpty()){call.reject("Activation code is required.");return;}
        try {
            LicenseResult r=verifyLicense(code.trim());
            if(!r.active){call.resolve(toJSObject(r));return;}
            getContext().getSharedPreferences(PREFS,Context.MODE_PRIVATE).edit().putString(LICENSE_CODE,code.trim()).apply();
            call.resolve(toJSObject(r));
        } catch(Exception e){call.reject("Activation failed.",e);}
    }
    private LicenseResult verifyStoredLicense() throws Exception {
        String code=getContext().getSharedPreferences(PREFS,Context.MODE_PRIVATE).getString(LICENSE_CODE,null);
        return code==null?LicenseResult.inactive(getDeviceIdValue(),"No activation code has been entered."):verifyLicense(code);
    }
    private LicenseResult verifyLicense(String code) throws Exception {
        String[] parts=code.split("\\.",2);
        if(parts.length!=2)return LicenseResult.inactive(getDeviceIdValue(),"Invalid activation code format.");
        byte[] payloadBytes=decode(parts[0]), signatureBytes=decode(parts[1]);
        Signature verifier=Signature.getInstance("SHA256withRSA");
        verifier.initVerify(loadPublicKey()); verifier.update(payloadBytes);
        if(!verifier.verify(signatureBytes))return LicenseResult.inactive(getDeviceIdValue(),"Invalid activation signature.");
        JSONObject p=new JSONObject(new String(payloadBytes,StandardCharsets.UTF_8));
        String device=getDeviceIdValue();
        if(!"Dibehier Pharmacy".equals(p.optString("product","")))return LicenseResult.inactive(device,"This license is not for Dibehier Pharmacy.");
        if(!device.equals(p.optString("deviceId","")))return LicenseResult.inactive(device,"This license belongs to a different device.");
        long expires=p.optLong("expiresAt",0L);
        if(expires>0L&&System.currentTimeMillis()>expires)return LicenseResult.inactive(device,"This license has expired.");
        return LicenseResult.active(device,p.optString("customerName",""),p.optString("licenseType","Lifetime"),expires);
    }
    private String getDeviceIdValue() {
        String id=Settings.Secure.getString(getContext().getContentResolver(),Settings.Secure.ANDROID_ID);
        if(id==null||id.trim().isEmpty())id=getContext().getPackageName();
        try {
            byte[] h=MessageDigest.getInstance("SHA-256").digest(id.getBytes(StandardCharsets.UTF_8));
            StringBuilder s=new StringBuilder(); for(byte b:h)s.append(String.format(Locale.US,"%02X",b));
            return "DH-"+s.substring(0,16);
        } catch(Exception e){return "DH-"+Integer.toHexString(id.hashCode()).toUpperCase(Locale.US);}
    }
    private PublicKey loadPublicKey() throws Exception {
        String clean=PUBLIC_KEY_PEM.replace("-----BEGIN PUBLIC KEY-----","").replace("-----END PUBLIC KEY-----","").replaceAll("\\s+","");
        return KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.decode(clean,Base64.DEFAULT)));
    }
    private byte[] decode(String s){return Base64.decode(s,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
    private JSObject toJSObject(LicenseResult r){
        JSObject o=new JSObject(); o.put("active",r.active); o.put("deviceId",r.deviceId); o.put("customerName",r.customerName);
        o.put("licenseType",r.licenseType); o.put("expiresAt",r.expiresAt); if(r.message!=null)o.put("message",r.message); return o;
    }
    private static class LicenseResult {
        boolean active; String deviceId,customerName,licenseType,message; long expiresAt;
        static LicenseResult active(String d,String c,String t,long e){LicenseResult r=new LicenseResult();r.active=true;r.deviceId=d;r.customerName=c;r.licenseType=t;r.expiresAt=e;return r;}
        static LicenseResult inactive(String d,String m){LicenseResult r=new LicenseResult();r.active=false;r.deviceId=d;r.message=m;return r;}
    }
}
