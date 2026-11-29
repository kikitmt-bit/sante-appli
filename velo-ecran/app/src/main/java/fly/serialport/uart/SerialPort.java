package fly.serialport.uart;

import java.io.FileDescriptor;

/** (v12) La porte d'entrée de la bibliothèque du fabricant : mêmes noms (paquet, classe, champ, méthodes) que dans son appli,
 *  pour que sa partie en C s'y accroche. On l'utilise pour ouvrir le câble exactement comme iConsole+. */
public class SerialPort {
    public DeviceInfo mDeviceInfo;

    public SerialPort(DeviceInfo d) { this.mDeviceInfo = d; }

    public native FileDescriptor open(String chemin, int vitesse, int options);

    public native boolean close(FileDescriptor fd);
}
