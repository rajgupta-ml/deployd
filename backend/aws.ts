import { _InstanceType, AuthorizeSecurityGroupEgressCommand, CreateKeyPairCommand, CreateSecurityGroupCommand, DescribeImagesCommand, EC2Client, RunInstancesCommand, type AuthorizeSecurityGroupEgressCommandInput, type CreateKeyPairCommandOutput, type CreateSecurityGroupCommandInput, type CreateSecurityGroupCommandOutput, type IpPermission, type RunInstancesCommandInput } from "@aws-sdk/client-ec2"
import { CreateInstancesCommand, type CreateInstancesCommandInput } from "@aws-sdk/client-lightsail";
import axios from "axios";




type Crediantils =  {
    accessKeyId :string,
    secretAccessKey : string
}

class InstanceInit {
    private ec2Instance : EC2Client;
    private keyPair : CreateKeyPairCommandOutput | null = null;
    private sg : CreateSecurityGroupCommandOutput | null = null;
    private ipAddress : string | null = null
    constructor () {   
        const credentials = this.getInstanceCred();
        this.ec2Instance = new EC2Client({region : "ap-south-1", credentials});
        this.getIp();
    }


    private getIp = async() => {
        this.ipAddress =  (await axios.get("http://checkip.amazonaws.com")).data
        
    }

    // This will change to get the ID and Secret from db
    private getInstanceCred = () : Crediantils => {
        const accessKeyId = process.env.ACCESS_KEY!
        const secretAccessKey = process.env.SECRET_KEY!

        return {
            accessKeyId,
            secretAccessKey
        }
    }
    private createKeyPair = async () => {
        const cmd = new CreateKeyPairCommand({KeyName : "deployd"})
        // Check the DB if key pair is present or not if present get the keypair
        this.keyPair = await this.ec2Instance.send(cmd)
        console.log("Key Pair Created")
    }


    private createSecurityGroup = async () => {
        const params : CreateSecurityGroupCommandInput = {
            GroupName : "deployed Group",
            Description : "This is automaticaly generated using Deployd",
        }
        try{
            const cmd =new CreateSecurityGroupCommand(params);
            this.sg = await this.ec2Instance.send(cmd);
            console.log("Security Group Created")

        }catch(error){
            console.log(error);
        }

    }

    private authorizeTheSecurityForThisIp = async () => {
        if(!this.sg || !this.ipAddress) {
            return
        }
        console.log(this.ipAddress)
        const params : AuthorizeSecurityGroupEgressCommandInput = {
            GroupId : this.sg.GroupId, 
            IpPermissions :[
                {
                    IpProtocol: "tcp",
                    FromPort: 22,
                    ToPort: 22,
                    IpRanges: [{ CidrIp: `${this.ipAddress.trim()}/32` }],
                  },
            ] as IpPermission[]
        }

        try {
            const cmd = new AuthorizeSecurityGroupEgressCommand(params)
            const data = await this.ec2Instance.send(cmd)
            console.log("Security Group Authorized");
        } catch (error) {
            console.log(error)
        }
    }

    private runInstance = async () => {
        if(!this.keyPair || !this.sg || ! this.sg.GroupId){
            return;
        }
        const params  :RunInstancesCommandInput = {
            MaxCount : 1,
            MinCount : 1,
            KeyName : this.keyPair?.KeyName || "deployd",
            SecurityGroupIds : [this.sg.GroupId],
            ImageId : "ami-0f918f7e67a3323f0",
            InstanceType : _InstanceType["t2_micro"]
        }

        try {
            const cmd = new RunInstancesCommand(params);
            const data = await this.ec2Instance.send(cmd)
            console.log("Instance Runnig: ", data)
        } catch (error) {
            console.log(error);
        }
    }

    public getImageIds = async () => {
        const cmd = new DescribeImagesCommand()
        const data =  await this.ec2Instance.send(cmd)
        console.log(data);

    }
    public initPipeline = async () => {
        await this.createKeyPair();
        await this.createSecurityGroup();
        await this.authorizeTheSecurityForThisIp();
        await this.runInstance();
    }



}



const ec2Instance = new InstanceInit()
ec2Instance.initPipeline();


