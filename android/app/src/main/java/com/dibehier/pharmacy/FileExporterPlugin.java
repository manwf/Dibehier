package com.dibehier.pharmacy;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.widget.Toast;

import androidx.annotation.RequiresApi;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.PluginMethod;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "FileExporter")
public class FileExporterPlugin extends Plugin {

    @PluginMethod
    public void exportFile(PluginCall call) {
        String content = call.getString("content");
        String filename = call.getString("filename");
        String mimeType = call.getString("mimeType", "application/octet-stream");

        if (content == null || filename == null || filename.trim().isEmpty()) {
            call.reject("File content and filename are required.");
            return;
        }

        try {
            Uri uri;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                uri = saveWithMediaStore(content, filename, mimeType);
            } else {
                uri = saveLegacy(content, filename);
            }

            JSObject result = new JSObject();
            result.put("uri", uri != null ? uri.toString() : "");
            result.put("filename", filename);
            call.resolve(result);

            getActivity().runOnUiThread(() -> Toast.makeText(
                    getContext(),
                    "Saved to Downloads/Dibehier Pharmacy: " + filename,
                    Toast.LENGTH_LONG
            ).show());
        } catch (Exception e) {
            call.reject("Unable to save file: " + e.getMessage(), e);
        }
    }

    @RequiresApi(api = Build.VERSION_CODES.Q)
    private Uri saveWithMediaStore(String content, String filename, String mimeType) throws Exception {
        ContentResolver resolver = getContext().getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.Downloads.DISPLAY_NAME, filename);
        values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
        values.put(MediaStore.Downloads.RELATIVE_PATH,
                Environment.DIRECTORY_DOWNLOADS + File.separator + "Dibehier Pharmacy");
        values.put(MediaStore.Downloads.IS_PENDING, 1);

        Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
        if (uri == null) {
            throw new IllegalStateException("Android could not create the file in Downloads.");
        }

        try (OutputStream output = resolver.openOutputStream(uri)) {
            if (output == null) {
                throw new IllegalStateException("Android could not open the new file.");
            }
            output.write(content.getBytes(StandardCharsets.UTF_8));
            output.flush();
        } catch (Exception e) {
            resolver.delete(uri, null, null);
            throw e;
        }

        ContentValues published = new ContentValues();
        published.put(MediaStore.Downloads.IS_PENDING, 0);
        resolver.update(uri, published, null, null);
        return uri;
    }

    private Uri saveLegacy(String content, String filename) throws Exception {
        File downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        File folder = new File(downloads, "Dibehier Pharmacy");
        if (!folder.exists() && !folder.mkdirs()) {
            throw new IllegalStateException("Unable to create the Downloads/Dibehier Pharmacy folder.");
        }

        File file = new File(folder, filename);
        try (FileOutputStream output = new FileOutputStream(file)) {
            output.write(content.getBytes(StandardCharsets.UTF_8));
            output.flush();
        }
        return Uri.fromFile(file);
    }
}
