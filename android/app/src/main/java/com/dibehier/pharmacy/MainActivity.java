package com.dibehier.pharmacy;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(FileExporterPlugin.class);
        registerPlugin(LicensePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
