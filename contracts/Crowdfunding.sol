// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

contract Crowdfunding {
    enum ProjectStatus { Active, Success, Failed }

    struct Milestone {
        string description;
        uint256 releasePercent;
        bool completed;
    }

    struct Project {
        uint256 id;
        address payable creator;
        string name;
        string description;
        uint256 goal;
        uint256 deadline;
        uint256 currentAmount;
        uint256 releasedAmount;
        ProjectStatus status;
        uint256 donorCount;
        Milestone[] milestones;
    }

    struct DonorInfo {
        address donor;
        uint256 amount;
        bool isEarlySupporter;
    }

    uint256 public projectCount;
    mapping(uint256 => Project) public projects;
    mapping(uint256 => mapping(address => uint256)) public donations;
    mapping(uint256 => address[]) private donorList;
    mapping(uint256 => mapping(address => bool)) private hasDonated;
    mapping(uint256 => uint256) private donorIndex;

    event ProjectCreated(
        uint256 indexed projectId,
        address indexed creator,
        string name,
        uint256 goal,
        uint256 deadline
    );
    event DonationReceived(
        uint256 indexed projectId,
        address indexed donor,
        uint256 amount,
        bool isEarlySupporter
    );
    event MilestoneCompleted(
        uint256 indexed projectId,
        uint256 milestoneIndex,
        uint256 releasedAmount
    );
    event FundsReleased(
        uint256 indexed projectId,
        address indexed creator,
        uint256 amount
    );
    event ProjectEnded(
        uint256 indexed projectId,
        ProjectStatus status,
        uint256 totalRaised
    );
    event RefundClaimed(
        uint256 indexed projectId,
        address indexed donor,
        uint256 amount
    );

    modifier onlyCreator(uint256 _projectId) {
        require(msg.sender == projects[_projectId].creator, "Only project creator");
        _;
    }

    modifier projectExists(uint256 _projectId) {
        require(_projectId > 0 && _projectId <= projectCount, "Project does not exist");
        _;
    }

    function createProject(
        string memory _name,
        string memory _description,
        uint256 _goal,
        uint256 _durationSeconds,
        string[] memory _milestoneDescriptions,
        uint256[] memory _milestonePercents
    ) external {
        require(_goal > 0, "Goal must be > 0");
        require(_durationSeconds > 0, "Duration must be > 0");
        require(
            _milestoneDescriptions.length == _milestonePercents.length,
            "Milestone arrays length mismatch"
        );

        projectCount++;
        Project storage p = projects[projectCount];
        p.id = projectCount;
        p.creator = payable(msg.sender);
        p.name = _name;
        p.description = _description;
        p.goal = _goal;
        p.deadline = block.timestamp + _durationSeconds;
        p.status = ProjectStatus.Active;

        uint256 totalPercent;
        for (uint256 i = 0; i < _milestoneDescriptions.length; i++) {
            require(_milestonePercents[i] > 0, "Milestone percent must be > 0");
            totalPercent += _milestonePercents[i];
            p.milestones.push(Milestone({
                description: _milestoneDescriptions[i],
                releasePercent: _milestonePercents[i],
                completed: false
            }));
        }
        require(totalPercent <= 100, "Total milestone percent exceeds 100");

        emit ProjectCreated(projectCount, msg.sender, _name, _goal, p.deadline);
    }

    function donate(uint256 _projectId) external payable projectExists(_projectId) {
        Project storage p = projects[_projectId];
        require(p.status == ProjectStatus.Active, "Project not active");
        require(block.timestamp < p.deadline, "Project deadline passed");
        require(msg.value > 0, "Donation must be > 0");

        bool isEarly = false;
        if (!hasDonated[_projectId][msg.sender]) {
            hasDonated[_projectId][msg.sender] = true;
            donorList[_projectId].push(msg.sender);
            donorIndex[_projectId]++;
            p.donorCount++;
            if (donorIndex[_projectId] <= 10) {
                isEarly = true;
            }
        }

        donations[_projectId][msg.sender] += msg.value;
        p.currentAmount += msg.value;

        emit DonationReceived(_projectId, msg.sender, msg.value, isEarly);
    }

    function completeMilestone(uint256 _projectId, uint256 _milestoneIndex)
        external
        projectExists(_projectId)
        onlyCreator(_projectId)
    {
        Project storage p = projects[_projectId];
        require(p.status == ProjectStatus.Active, "Project not active");
        require(_milestoneIndex < p.milestones.length, "Invalid milestone index");
        require(!p.milestones[_milestoneIndex].completed, "Milestone already completed");

        p.milestones[_milestoneIndex].completed = true;

        uint256 unreleased = p.currentAmount - p.releasedAmount;
        uint256 releaseAmount = (p.goal * p.milestones[_milestoneIndex].releasePercent) / 100;

        if (releaseAmount > unreleased) {
            releaseAmount = unreleased;
        }

        p.releasedAmount += releaseAmount;

        if (releaseAmount > 0) {
            (bool sent, ) = p.creator.call{value: releaseAmount}("");
            require(sent, "Milestone release transfer failed");
        }

        emit MilestoneCompleted(_projectId, _milestoneIndex, releaseAmount);
        emit FundsReleased(_projectId, p.creator, releaseAmount);
    }

    function endProject(uint256 _projectId) external projectExists(_projectId) {
        Project storage p = projects[_projectId];
        require(p.status == ProjectStatus.Active, "Project already ended");
        require(block.timestamp >= p.deadline, "Deadline not reached");

        if (p.currentAmount >= p.goal) {
            p.status = ProjectStatus.Success;
            uint256 remaining = p.currentAmount - p.releasedAmount;
            p.releasedAmount = p.currentAmount;
            if (remaining > 0) {
                (bool sent, ) = p.creator.call{value: remaining}("");
                require(sent, "Final transfer failed");
            }
        } else {
            p.status = ProjectStatus.Failed;
        }

        emit ProjectEnded(_projectId, p.status, p.currentAmount);
    }

    function claimRefund(uint256 _projectId) external projectExists(_projectId) {
        Project storage p = projects[_projectId];
        require(p.status == ProjectStatus.Failed, "Project not failed");
        uint256 donated = donations[_projectId][msg.sender];
        require(donated > 0, "No donation to refund");

        uint256 refundAmount = donated;
        if (p.releasedAmount > 0 && p.currentAmount > 0) {
            refundAmount = (donated * (p.currentAmount - p.releasedAmount)) / p.currentAmount;
        }
        require(refundAmount > 0, "Nothing refundable");

        donations[_projectId][msg.sender] = 0;
        (bool sent, ) = payable(msg.sender).call{value: refundAmount}("");
        require(sent, "Refund transfer failed");

        emit RefundClaimed(_projectId, msg.sender, refundAmount);
    }

    function getProjectMeta(uint256 _projectId)
        external
        view
        projectExists(_projectId)
        returns (
            uint256 id,
            address creator,
            uint256 goal,
            uint256 deadline,
            uint256 currentAmount,
            uint256 releasedAmount,
            ProjectStatus status,
            uint256 donorCount
        )
    {
        Project storage p = projects[_projectId];
        return (p.id, p.creator, p.goal, p.deadline, p.currentAmount, p.releasedAmount, p.status, p.donorCount);
    }

    function getProjectName(uint256 _projectId)
        external
        view
        projectExists(_projectId)
        returns (string memory name, string memory description)
    {
        Project storage p = projects[_projectId];
        return (p.name, p.description);
    }

    function getAllProjectMeta()
        external
        view
        returns (
            uint256[] memory ids,
            address[] memory creators,
            uint256[] memory goals,
            uint256[] memory deadlines,
            uint256[] memory currentAmounts,
            uint256[] memory releasedAmounts,
            ProjectStatus[] memory statuses,
            uint256[] memory donorCounts
        )
    {
        uint256 count = projectCount;
        ids = new uint256[](count);
        creators = new address[](count);
        goals = new uint256[](count);
        deadlines = new uint256[](count);
        currentAmounts = new uint256[](count);
        releasedAmounts = new uint256[](count);
        statuses = new ProjectStatus[](count);
        donorCounts = new uint256[](count);

        for (uint256 i = 0; i < count; i++) {
            Project storage p = projects[i + 1];
            ids[i] = p.id;
            creators[i] = p.creator;
            goals[i] = p.goal;
            deadlines[i] = p.deadline;
            currentAmounts[i] = p.currentAmount;
            releasedAmounts[i] = p.releasedAmount;
            statuses[i] = p.status;
            donorCounts[i] = p.donorCount;
        }
    }

    function getAllProjectNames()
        external
        view
        returns (string[] memory names, string[] memory descriptions)
    {
        uint256 count = projectCount;
        names = new string[](count);
        descriptions = new string[](count);
        for (uint256 i = 0; i < count; i++) {
            Project storage p = projects[i + 1];
            names[i] = p.name;
            descriptions[i] = p.description;
        }
    }

    function getDonors(uint256 _projectId)
        external
        view
        projectExists(_projectId)
        returns (DonorInfo[] memory)
    {
        address[] storage list = donorList[_projectId];
        DonorInfo[] memory result = new DonorInfo[](list.length);
        for (uint256 i = 0; i < list.length; i++) {
            address d = list[i];
            result[i] = DonorInfo({
                donor: d,
                amount: donations[_projectId][d],
                isEarlySupporter: i < 10
            });
        }
        return result;
    }

    function getMilestones(uint256 _projectId)
        external
        view
        projectExists(_projectId)
        returns (Milestone[] memory)
    {
        return projects[_projectId].milestones;
    }

    function getDonationAmount(uint256 _projectId, address _donor)
        external
        view
        projectExists(_projectId)
        returns (uint256)
    {
        return donations[_projectId][_donor];
    }

    function isEarlySupporter(uint256 _projectId, address _donor)
        external
        view
        projectExists(_projectId)
        returns (bool)
    {
        address[] storage list = donorList[_projectId];
        for (uint256 i = 0; i < list.length && i < 10; i++) {
            if (list[i] == _donor) {
                return true;
            }
        }
        return false;
    }
}
