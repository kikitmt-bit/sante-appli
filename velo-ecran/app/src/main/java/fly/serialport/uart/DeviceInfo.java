package fly.serialport.uart;

/** (v12) Ce que la bibliothèque du fabricant (libFly_SerialPort2.so, prise sur le vélo, jamais dans ce dépôt) lit avant d'ouvrir le câble :
 *  le nom du paquet et un code (AppId = MD5 du nom du paquet suivi d'un mot fixe). Mêmes noms de champs que chez le fabricant. */
public class DeviceInfo {
    public final String AppId;
    public final String AppPackageName;

    public DeviceInfo(String appId, String paquet) {
        this.AppId = appId;
        this.AppPackageName = paquet;
    }
}
