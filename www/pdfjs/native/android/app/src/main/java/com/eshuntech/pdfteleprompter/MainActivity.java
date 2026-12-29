
package com.eshuntech.pdfteleprompter;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PdfSpeechPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
